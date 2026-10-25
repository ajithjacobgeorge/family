// Directory page — searchable member rolodex
import React, { useState, useMemo } from 'react';
import { Search, Download, UserPlus, Filter, X } from 'lucide-react';
import { useAppStore } from '../store';
import { getInitials, formatDate, exportCSV } from '../utils';
import { MemberForm } from '../components/MemberForm';
import { ProfileDrawer } from '../components/ProfileDrawer';
import type { Member } from '../types';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];

export function DirectoryPage() {
  const { state } = useAppStore();
  const isAdmin = state.authLevel === 'admin';
  const [query, setQuery]           = useState('');
  const [branchFilter, setBranch]   = useState('');
  const [livingFilter, setLiving]   = useState<'all' | 'living' | 'deceased'>('all');
  const [bloodFilter, setBlood]     = useState('');
  const [showAdd, setShowAdd]       = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  const branchMap = useMemo(() => new Map(state.branches.map(b => [b.id, b])), [state.branches]);

  const filtered = useMemo(() => {
    const q = query.toLowerCase();
    return state.members.filter(m => {
      const name = `${m.firstName} ${m.lastName} ${m.maidenName ?? ''}`.toLowerCase();
      const matchQ = !q || name.includes(q) || (m.occupation ?? '').toLowerCase().includes(q) ||
        (m.contact?.city ?? '').toLowerCase().includes(q);
      const matchBranch = !branchFilter || m.branchId === branchFilter;
      const matchLiving = livingFilter === 'all' || (livingFilter === 'living' ? m.isLiving : !m.isLiving);
      const matchBlood  = !bloodFilter || m.bloodGroup === bloodFilter;
      return matchQ && matchBranch && matchLiving && matchBlood;
    }).sort((a, b) => a.firstName.localeCompare(b.firstName));
  }, [state.members, query, branchFilter, livingFilter, bloodFilter]);

  const activeFilters = [branchFilter, livingFilter !== 'all' ? livingFilter : '', bloodFilter].filter(Boolean).length;

  return (
    <div className="page-content">
      {/* Header */}
      <div className="flex items-center justify-between" style={{ marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ marginBottom: 4 }}>Family Directory</h1>
          <p className="text-sm text-muted">{filtered.length} of {state.members.length} members</p>
        </div>
        <div className="flex items-center gap-2">
          {isAdmin && (
            <button id="dir-add" className="btn btn-primary" onClick={() => setShowAdd(true)}>
              <UserPlus size={16} /> Add Member
            </button>
          )}
          <button
            id="dir-export"
            className="btn btn-ghost"
            onClick={() => exportCSV(filtered, isAdmin)}
            title="Export CSV"
          >
            <Download size={16} /> Export
          </button>
        </div>
      </div>

      {/* Search + Filters */}
      <div className="flex gap-3" style={{ marginBottom: 20, flexWrap: 'wrap' }}>
        <div className="search-bar" style={{ flex: 1, minWidth: 200, maxWidth: '100%' }}>
          <Search size={16} className="search-icon" />
          <input
            id="dir-search"
            className="input"
            style={{ paddingLeft: 40 }}
            placeholder="Search by name, occupation, city…"
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
        </div>
        <button
          id="dir-filters-toggle"
          className={`btn btn-ghost ${showFilters ? 'active' : ''}`}
          style={{ position: 'relative' }}
          onClick={() => setShowFilters(f => !f)}
        >
          <Filter size={15} /> Filters
          {activeFilters > 0 && (
            <span style={{
              position: 'absolute', top: -4, right: -4,
              background: 'var(--clr-accent-1)', color: '#1a1208',
              borderRadius: '50%', width: 16, height: 16,
              fontSize: '0.65rem', fontWeight: 700,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              {activeFilters}
            </span>
          )}
        </button>
      </div>

      {/* Filter panel */}
      {showFilters && (
        <div className="card" style={{ marginBottom: 20, display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          <div className="form-group" style={{ flex: 1, minWidth: 150 }}>
            <label className="form-label">Branch</label>
            <select id="dir-filter-branch" className="select input" value={branchFilter} onChange={e => setBranch(e.target.value)}>
              <option value="">All branches</option>
              {state.branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>
          <div className="form-group" style={{ flex: 1, minWidth: 150 }}>
            <label className="form-label">Status</label>
            <select id="dir-filter-living" className="select input" value={livingFilter} onChange={e => setLiving(e.target.value as 'all' | 'living' | 'deceased')}>
              <option value="all">All</option>
              <option value="living">Living</option>
              <option value="deceased">Deceased</option>
            </select>
          </div>
          <div className="form-group" style={{ flex: 1, minWidth: 150 }}>
            <label className="form-label">Blood Group</label>
            <select id="dir-filter-blood" className="select input" value={bloodFilter} onChange={e => setBlood(e.target.value)}>
              <option value="">Any</option>
              {BLOOD_GROUPS.map(bg => <option key={bg} value={bg}>{bg}</option>)}
            </select>
          </div>
          {activeFilters > 0 && (
            <div style={{ alignSelf: 'flex-end' }}>
              <button id="dir-clear-filters" className="btn btn-ghost btn-sm" onClick={() => {
                setBranch(''); setLiving('all'); setBlood('');
              }}>
                <X size={13} /> Clear
              </button>
            </div>
          )}
        </div>
      )}

      {/* Member Grid */}
      {filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">
            <Search size={32} style={{ opacity: 0.4 }} />
          </div>
          <h3>No members found</h3>
          <p>{query ? `No results for "${query}"` : 'No members match the selected filters.'}</p>
        </div>
      ) : (
        <div className="member-grid">
          {filtered.map(member => {
            const branch = branchMap.get(member.branchId);
            const initials = getInitials(member.firstName, member.lastName);
            return (
              <div
                key={member.id}
                id={`dir-member-${member.id}`}
                className="member-card"
                onClick={() => setSelectedId(member.id)}
              >
                {/* Branch color strip */}
                <div style={{
                  position: 'absolute', top: 0, left: 0, right: 0, height: 3,
                  background: branch?.colorCode ?? 'var(--clr-accent-1)',
                  borderRadius: 'var(--r-lg) var(--r-lg) 0 0',
                }} />

                <div
                  className="avatar"
                  style={{
                    width: 60, height: 60, fontSize: '1.2rem', marginTop: 8,
                    background: member.avatarColor + '33',
                    color: member.avatarColor,
                    border: `2px solid ${member.avatarColor}60`,
                  }}
                >
                  {member.avatarUrl
                    ? <img src={member.avatarUrl} alt={member.firstName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    : initials
                  }
                </div>

                <div>
                  <div className="member-card-name">{member.firstName} {member.lastName}</div>
                  {member.occupation && (
                    <div className="member-card-meta">{member.occupation}</div>
                  )}
                  {(member.contact?.city || member.contact?.country) && (
                    <div className="member-card-meta" style={{ marginTop: 2 }}>
                      {[member.contact.city, member.contact.country].filter(Boolean).join(', ')}
                    </div>
                  )}
                </div>

                <div className="flex gap-2" style={{ flexWrap: 'wrap', justifyContent: 'center' }}>
                  {branch && (
                    <span className="badge" style={{
                      background: branch.colorCode + '22',
                      color: branch.colorCode,
                    }}>
                      {branch.name}
                    </span>
                  )}
                  {!member.isLiving && (
                    <span className="badge" style={{ background: '#ffffff10', color: 'var(--txt-muted)' }}>
                      Deceased
                    </span>
                  )}
                  {member.bloodGroup && (
                    <span className="badge" style={{ background: '#b8545022', color: '#ff8070' }}>
                      {member.bloodGroup}
                    </span>
                  )}
                </div>

                {member.birthDate && (
                  <div className="text-xs text-muted">
                    b. {formatDate(member.birthDate)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Profile Drawer */}
      {selectedId && (
        <ProfileDrawer
          memberId={selectedId}
          onClose={() => setSelectedId(null)}
          onNavigateToMember={id => setSelectedId(id)}
        />
      )}

      {showAdd && <MemberForm onClose={() => setShowAdd(false)} />}
    </div>
  );
}
