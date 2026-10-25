// ============================================================
// FAMILY TREE PAGE — Free-form pan/zoom canvas with D3 layout
// ============================================================
import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as d3 from 'd3';
import {
  ZoomIn, ZoomOut, Maximize2, UserPlus, Search, RefreshCw, Eye, EyeOff
} from 'lucide-react';
import { useAppStore } from '../store';
import { getInitials } from '../utils';
import type { Member } from '../types';
import { MemberForm } from '../components/MemberForm';
import { ProfileDrawer } from '../components/ProfileDrawer';

// ---- Layout constants ----
const NODE_W = 150;
const NODE_H = 80;
const H_GAP  = 60;
const V_GAP  = 100;
const CLUSTER_MARGIN = 200;

interface LayoutNode {
  member: Member;
  x: number;
  y: number;
  branchColor: string;
}

interface LayoutEdge {
  x1: number; y1: number;
  x2: number; y2: number;
  type: string;
  id: string;
}

function buildLayout(
  members: Member[],
  relationships: import('../types').Relationship[],
  branches: import('../types').Branch[]
) {
  const branchMap = new Map(branches.map(b => [b.id, b]));
  const memberMap = new Map(members.map(m => [m.id, m]));
  const nodes: LayoutNode[] = [];
  const edges: LayoutEdge[] = [];

  // Group members by branch
  const byBranch = new Map<string, Member[]>();
  for (const m of members) {
    if (!byBranch.has(m.branchId)) byBranch.set(m.branchId, []);
    byBranch.get(m.branchId)!.push(m);
  }

  // Simple hierarchical layout per branch cluster
  let clusterOffsetX = 60;

  for (const [branchId, branchMembers] of byBranch) {
    const branch = branchMap.get(branchId);
    const color  = branch?.colorCode ?? '#6c8ebf';

    // Build parent→children map within this branch
    const children = new Map<string | null, string[]>();
    children.set(null, []);
    for (const m of branchMembers) children.set(m.id, []);

    for (const rel of relationships) {
      if (rel.type === 'parent_child' || rel.type === 'adopted_child') {
        const parent = memberMap.get(rel.personAId);
        const child  = memberMap.get(rel.personBId);
        if (parent && child && parent.branchId === branchId && child.branchId === branchId) {
          children.get(parent.id)?.push(child.id);
        }
      }
    }

    // Find roots (no parent in branch)
    const hasParent = new Set<string>();
    for (const [parentId, childIds] of children) {
      if (parentId === null) continue;
      for (const cid of childIds) hasParent.add(cid);
    }
    const roots = branchMembers.filter(m => !hasParent.has(m.id)).map(m => m.id);

    // BFS layout
    const posMap = new Map<string, { x: number; y: number }>();
    let maxX = 0;
    const queue: { id: string; depth: number; siblingIdx: number; sibCount: number; parentX: number }[] = [];
    roots.forEach((id, i) => queue.push({ id, depth: 0, siblingIdx: i, sibCount: roots.length, parentX: 0 }));

    const depthWidth = new Map<number, number>();

    const layoutNode = (id: string, depth: number, xHint: number) => {
      const width = depthWidth.get(depth) ?? 0;
      const x = Math.max(xHint, width);
      depthWidth.set(depth, x + NODE_W + H_GAP);
      const y = depth * (NODE_H + V_GAP) + 60;
      posMap.set(id, { x, y });
      maxX = Math.max(maxX, x + NODE_W);

      const childIds = children.get(id) ?? [];
      let childX = x - ((childIds.length - 1) * (NODE_W + H_GAP)) / 2;
      for (const cid of childIds) {
        layoutNode(cid, depth + 1, Math.max(childX, depthWidth.get(depth + 1) ?? 0));
        childX += NODE_W + H_GAP;
      }
    };

    let xStart = clusterOffsetX;
    for (const root of roots) layoutNode(root, 0, xStart);

    // Place any isolated members (not in relationships) linearly
    for (const m of branchMembers) {
      if (!posMap.has(m.id)) {
        const w = depthWidth.get(0) ?? xStart;
        posMap.set(m.id, { x: w, y: 60 });
        depthWidth.set(0, w + NODE_W + H_GAP);
        maxX = Math.max(maxX, w + NODE_W);
      }
    }

    for (const m of branchMembers) {
      const pos = posMap.get(m.id) ?? { x: clusterOffsetX, y: 60 };
      nodes.push({ member: m, x: pos.x, y: pos.y, branchColor: color });
    }

    clusterOffsetX = maxX + CLUSTER_MARGIN;
  }

  // Build edges
  for (const rel of relationships) {
    const a = nodes.find(n => n.member.id === rel.personAId);
    const b = nodes.find(n => n.member.id === rel.personBId);
    if (a && b) {
      edges.push({
        x1: a.x + NODE_W / 2, y1: a.y + NODE_H / 2,
        x2: b.x + NODE_W / 2, y2: b.y + NODE_H / 2,
        type: rel.type,
        id: rel.id,
      });
    }
  }

  return { nodes, edges };
}

export function TreePage() {
  const { state, dispatch } = useAppStore();
  const isAdmin = state.authLevel === 'admin';
  const svgRef  = useRef<SVGSVGElement>(null);
  const gRef    = useRef<SVGGElement | null>(null);
  const zoomRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null);

  const [showAddMember, setShowAddMember] = useState(false);
  const [selectedId, setSelectedId]       = useState<string | null>(null);
  const [showLabels, setShowLabels]       = useState(true);
  const [searchQ, setSearchQ]             = useState('');

  const { nodes, edges } = buildLayout(state.members, state.relationships, state.branches);

  // ---- D3 Zoom setup ----
  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    const g   = svg.select<SVGGElement>('g.canvas-root');
    gRef.current = g.node();

    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.1, 3])
      .on('zoom', event => {
        g.attr('transform', event.transform.toString());
      });

    svg.call(zoom);
    zoomRef.current = zoom;

    // Initial fit
    if (nodes.length > 0) {
      const rect = svgRef.current.getBoundingClientRect();
      const minX = Math.min(...nodes.map(n => n.x));
      const maxX = Math.max(...nodes.map(n => n.x + NODE_W));
      const minY = Math.min(...nodes.map(n => n.y));
      const maxY = Math.max(...nodes.map(n => n.y + NODE_H));
      const tw = maxX - minX + 80;
      const th = maxY - minY + 80;
      const scale = Math.min(rect.width / tw, rect.height / th, 1) * 0.9;
      const tx = (rect.width  - tw * scale) / 2 - minX * scale + 40 * scale;
      const ty = (rect.height - th * scale) / 2 - minY * scale + 40 * scale;
      svg.call(zoom.transform, d3.zoomIdentity.translate(tx, ty).scale(scale));
    }
  }, [nodes.length, edges.length]);

  const handleZoom = (factor: number) => {
    if (!svgRef.current || !zoomRef.current) return;
    d3.select(svgRef.current).transition().duration(300)
      .call(zoomRef.current.scaleBy, factor);
  };

  const handleFit = () => {
    if (!svgRef.current || !zoomRef.current || nodes.length === 0) return;
    const rect = svgRef.current.getBoundingClientRect();
    const minX = Math.min(...nodes.map(n => n.x));
    const maxX = Math.max(...nodes.map(n => n.x + NODE_W));
    const minY = Math.min(...nodes.map(n => n.y));
    const maxY = Math.max(...nodes.map(n => n.y + NODE_H));
    const tw = maxX - minX + 80;
    const th = maxY - minY + 80;
    const scale = Math.min(rect.width / tw, rect.height / th, 1) * 0.9;
    const tx = (rect.width  - tw * scale) / 2 - minX * scale + 40 * scale;
    const ty = (rect.height - th * scale) / 2 - minY * scale + 40 * scale;
    d3.select(svgRef.current).transition().duration(400)
      .call(zoomRef.current.transform, d3.zoomIdentity.translate(tx, ty).scale(scale));
  };

  // Search highlight: zoom to member
  const handleSearch = useCallback((query: string) => {
    setSearchQ(query);
    if (!query.trim() || !svgRef.current || !zoomRef.current) return;
    const q = query.toLowerCase();
    const found = nodes.find(n =>
      (n.member.firstName + ' ' + n.member.lastName).toLowerCase().includes(q)
    );
    if (!found) return;
    const rect = svgRef.current.getBoundingClientRect();
    const scale = 1.2;
    const tx = rect.width  / 2 - (found.x + NODE_W  / 2) * scale;
    const ty = rect.height / 2 - (found.y + NODE_H / 2) * scale;
    d3.select(svgRef.current).transition().duration(500)
      .call(zoomRef.current.transform, d3.zoomIdentity.translate(tx, ty).scale(scale));
    setSelectedId(found.member.id);
  }, [nodes]);

  // Edge color by type
  const edgeColor = (type: string) => ({
    parent_child:  '#d4a85360',
    spouse:        '#b85450a0',
    adopted_child: '#82b36660',
    sibling:       '#9673a660',
  }[type] ?? '#ffffff20');

  const edgeDash = (type: string) => type === 'adopted_child' ? '6,4' : undefined;

  const isEmpty = nodes.length === 0;

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', position: 'relative' }}>
      {/* Toolbar */}
      <div className="tree-toolbar">
        {/* Search */}
        <div style={{ position: 'relative' }}>
          <Search size={14} style={{ position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)', color: 'var(--txt-muted)', pointerEvents: 'none' }} />
          <input
            id="tree-search"
            className="input"
            style={{ paddingLeft: 28, width: 180, height: 32, fontSize: '0.82rem', borderRadius: 'var(--r-full)' }}
            placeholder="Search member…"
            value={searchQ}
            onChange={e => handleSearch(e.target.value)}
          />
        </div>

        <div className="divider" style={{ width: 1, height: 20, background: 'var(--clr-border)' }} />

        <button id="tree-zoom-in"  className="btn btn-ghost btn-icon btn-sm" onClick={() => handleZoom(1.3)} title="Zoom In"><ZoomIn size={15} /></button>
        <button id="tree-zoom-out" className="btn btn-ghost btn-icon btn-sm" onClick={() => handleZoom(0.77)} title="Zoom Out"><ZoomOut size={15} /></button>
        <button id="tree-fit"      className="btn btn-ghost btn-icon btn-sm" onClick={handleFit} title="Fit all"><Maximize2 size={15} /></button>
        <button
          id="tree-labels"
          className="btn btn-ghost btn-icon btn-sm"
          onClick={() => setShowLabels(l => !l)}
          title={showLabels ? 'Hide labels' : 'Show labels'}
        >
          {showLabels ? <Eye size={15} /> : <EyeOff size={15} />}
        </button>

        {isAdmin && (
          <>
            <div className="divider" style={{ width: 1, height: 20, background: 'var(--clr-border)' }} />
            <button id="tree-add-member" className="btn btn-primary btn-sm" onClick={() => setShowAddMember(true)}>
              <UserPlus size={14} /> Add Member
            </button>
          </>
        )}
      </div>

      {/* Branch legend (top-right) */}
      <div className="tree-branches-panel">
        <div className="glass" style={{ borderRadius: 'var(--r-lg)', padding: '10px 12px' }}>
          <p style={{ fontSize: '0.7rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--txt-muted)', marginBottom: 6 }}>Branches</p>
          {state.branches.map(b => (
            <div key={b.id} className="branch-chip">
              <div className="branch-dot" style={{ background: b.colorCode }} />
              <span className="truncate" style={{ fontSize: '0.78rem' }}>{b.name}</span>
            </div>
          ))}
          {state.branches.length === 0 && (
            <p style={{ fontSize: '0.75rem', color: 'var(--txt-muted)' }}>No branches yet</p>
          )}
        </div>
      </div>

      {/* SVG Canvas */}
      <div className="tree-canvas-wrapper">
        {isEmpty ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <UserPlus size={36} style={{ color: 'var(--txt-muted)' }} />
            </div>
            <h3>No members yet</h3>
            <p>Start building your family tree by adding the first member.</p>
            {isAdmin && (
              <button id="tree-add-first" className="btn btn-primary" onClick={() => setShowAddMember(true)}>
                <UserPlus size={16} /> Add First Member
              </button>
            )}
          </div>
        ) : (
          <svg
            ref={svgRef}
            width="100%"
            height="100%"
            style={{ display: 'block', cursor: 'grab' }}
            onClick={e => {
              if (e.target === svgRef.current || (e.target as Element).tagName === 'svg') {
                setSelectedId(null);
                dispatch({ type: 'SET_SELECTED_MEMBER', id: null });
              }
            }}
          >
            <defs>
              <marker id="arrow-end" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
                <path d="M0,0 L0,6 L8,3 z" fill="#d4a85360" />
              </marker>
            </defs>
            <g className="canvas-root">
              {/* Edges */}
              {edges.map(e => (
                <line
                  key={e.id}
                  x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2}
                  stroke={edgeColor(e.type)}
                  strokeWidth={e.type === 'spouse' ? 2 : 1.5}
                  strokeDasharray={edgeDash(e.type)}
                  strokeLinecap="round"
                />
              ))}

              {/* Nodes */}
              {nodes.map(({ member, x, y, branchColor }) => {
                const isSelected = selectedId === member.id;
                const isHighlighted = searchQ
                  ? (member.firstName + ' ' + member.lastName).toLowerCase().includes(searchQ.toLowerCase())
                  : false;
                const opacity = searchQ && !isHighlighted ? 0.3 : 1;

                return (
                  <g
                    key={member.id}
                    transform={`translate(${x},${y})`}
                    style={{ cursor: 'pointer', opacity, transition: 'opacity 0.2s' }}
                    onClick={e => {
                      e.stopPropagation();
                      const id = member.id;
                      setSelectedId(id);
                      dispatch({ type: 'SET_SELECTED_MEMBER', id });
                    }}
                  >
                    {/* Card background */}
                    <rect
                      width={NODE_W}
                      height={NODE_H}
                      rx={10}
                      ry={10}
                      fill="#1e1e2a"
                      stroke={isSelected ? branchColor : isHighlighted ? '#d4a853' : branchColor + '60'}
                      strokeWidth={isSelected ? 2.5 : 1.5}
                      filter={isSelected ? `drop-shadow(0 0 8px ${branchColor}80)` : undefined}
                    />

                    {/* Color accent bar */}
                    <rect
                      width={4}
                      height={NODE_H - 20}
                      x={0}
                      y={10}
                      rx={2}
                      fill={branchColor}
                      opacity={0.8}
                    />

                    {/* Avatar circle */}
                    <circle
                      cx={30}
                      cy={NODE_H / 2}
                      r={20}
                      fill={member.avatarColor + '33'}
                      stroke={member.avatarColor}
                      strokeWidth={1.5}
                    />
                    <text
                      x={30}
                      y={NODE_H / 2}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={11}
                      fontWeight={700}
                      fill={member.avatarColor}
                      fontFamily="Playfair Display, serif"
                    >
                      {getInitials(member.firstName, member.lastName)}
                    </text>

                    {/* Name */}
                    {showLabels && (
                      <>
                        <text
                          x={58}
                          y={NODE_H / 2 - 8}
                          fontSize={11.5}
                          fontWeight={600}
                          fill="#f0ede8"
                          fontFamily="Playfair Display, serif"
                        >
                          {member.firstName}
                        </text>
                        <text
                          x={58}
                          y={NODE_H / 2 + 8}
                          fontSize={10}
                          fill="#a09a8e"
                          fontFamily="Inter, sans-serif"
                        >
                          {member.lastName}
                        </text>
                        {!member.isLiving && (
                          <text
                            x={58}
                            y={NODE_H / 2 + 22}
                            fontSize={9}
                            fill="#6b6560"
                            fontFamily="Inter, sans-serif"
                          >
                            † Deceased
                          </text>
                        )}
                      </>
                    )}
                  </g>
                );
              })}
            </g>
          </svg>
        )}
      </div>

      {/* Profile Drawer */}
      {selectedId && (
        <ProfileDrawer
          memberId={selectedId}
          onClose={() => {
            setSelectedId(null);
            dispatch({ type: 'SET_SELECTED_MEMBER', id: null });
          }}
          onNavigateToMember={id => setSelectedId(id)}
        />
      )}

      {/* Add Member Modal */}
      {showAddMember && <MemberForm onClose={() => setShowAddMember(false)} />}
    </div>
  );
}
