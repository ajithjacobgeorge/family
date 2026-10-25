// Member profile drawer (right panel)
import React, { useState } from 'react';
import {
  X, Edit2, Trash2, UserPlus, Heart, Baby, Users,
  Calendar, MapPin, Briefcase, Droplets, Phone, Mail,
  ChevronRight
} from 'lucide-react';
import { useAppStore, deleteMemberFromDB, deleteRelationshipFromDB } from '../store';
import { getInitials, formatDate, getRelationLabel } from '../utils';
import type { Member, RelationType } from '../types';
import { MemberForm } from './MemberForm';
import { RelationshipForm } from './RelationshipForm';

interface ProfileDrawerProps {
  memberId: string;
  onClose: () => void;
  onNavigateToMember: (id: string) => void;
}

export function ProfileDrawer({ memberId, onClose, onNavigateToMember }: ProfileDrawerProps) {
  const { state, dispatch } = useAppStore();
  const isAdmin = state.authLevel === 'admin';
  const [editOpen, setEditOpen] = useState(false);
  const [addRelOpen, setAddRelOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const member = state.members.find(m => m.id === memberId);
  if (!member) return null;

  const branch = state.branches.find(b => b.id === member.branchId);

  // Get related members
  const rels = state.relationships.filter(
    r => r.personAId === memberId || r.personBId === memberId
  );
  const getRelatedMember = (r: typeof rels[0]) => {
    const otherId = r.personAId === memberId ? r.personBId : r.personAId;
    return state.members.find(m => m.id === otherId);
  };

  const parents   = rels.filter(r => r.type === 'parent_child' && r.personBId === memberId);
  const children  = rels.filter(r => (r.type === 'parent_child' || r.type === 'adopted_child') && r.personAId === memberId);
  const spouses   = rels.filter(r => r.type === 'spouse');
  const siblings  = rels.filter(r => r.type === 'sibling');

  const age = member.birthDate
    ? Math.floor((new Date(member.deathDate ?? Date.now()).getTime() - new Date(member.birthDate).getTime()) / (365.25 * 24 * 3600 * 1000))
    : null;

  const handleDelete = async () => {
    await deleteMemberFromDB(memberId, dispatch);
    onClose();
  };

  const RelRow = ({ label, rels: relList }: { label: string; rels: typeof rels }) => {
    if (!relList.length) return null;
    return (
      <div>
        <div className="profile-section-title">{label}</div>
        <div className="flex-col gap-2">
          {relList.map(r => {
            const rel = getRelatedMember(r);
            if (!rel) return null;
            return (
              <div key={r.id} className="flex items-center justify-between">
                <button
                  className="profile-relation-chip"
                  style={{ flex: 1 }}
                  onClick={() => onNavigateToMember(rel.id)}
                  id={`rel-${r.id}`}
                >
                  <div className="avatar" style={{
                    width: 28, height: 28, fontSize: '0.7rem',
                    background: rel.avatarColor + '33',
                    color: rel.avatarColor,
                    border: `1.5px solid ${rel.avatarColor}60`,
                  }}>
                    {getInitials(rel.firstName, rel.lastName)}
                  </div>
                  <span>{rel.firstName} {rel.lastName}</span>
                  <ChevronRight size={14} style={{ marginLeft: 'auto', opacity: 0.5 }} />
                </button>
                {isAdmin && (
                  <button
                    className="btn btn-ghost btn-icon btn-sm"
                    style={{ marginLeft: 4 }}
                    onClick={() => deleteRelationshipFromDB(r.id, dispatch)}
                    title="Remove relationship"
                    id={`rel-delete-${r.id}`}
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <>
      <div className="profile-drawer">
        {/* Header */}
        <div className="profile-header">
          <button
            id="profile-close"
            className="btn btn-ghost btn-icon btn-sm"
            style={{ position: 'absolute', top: 16, right: 16 }}
            onClick={onClose}
          >
            <X size={16} />
          </button>

          <div
            className="avatar"
            style={{
              width: 80, height: 80, fontSize: '1.6rem',
              background: member.avatarColor + '33',
              color: member.avatarColor,
              border: `3px solid ${member.avatarColor}`,
            }}
          >
            {member.avatarUrl
              ? <img src={member.avatarUrl} alt={member.firstName} />
              : getInitials(member.firstName, member.lastName)
            }
          </div>

          <div>
            <h3 style={{ margin: 0 }}>{member.firstName} {member.lastName}</h3>
            {member.maidenName && (
              <p className="text-sm text-muted">née {member.maidenName}</p>
            )}
            <div className="flex items-center gap-2" style={{ marginTop: 6, justifyContent: 'center', flexWrap: 'wrap' }}>
              {branch && (
                <span className="badge" style={{
                  background: branch.colorCode + '22',
                  color: branch.colorCode,
                  border: `1px solid ${branch.colorCode}40`,
                }}>
                  {branch.name}
                </span>
              )}
              {!member.isLiving && (
                <span className="badge" style={{ background: '#ffffff15', color: 'var(--txt-muted)' }}>
                  Deceased
                </span>
              )}
              {age !== null && age >= 0 && (
                <span className="text-xs text-muted">{age} yrs</span>
              )}
            </div>
          </div>

          {isAdmin && (
            <div className="flex gap-2">
              <button id="profile-edit" className="btn btn-ghost btn-sm" onClick={() => setEditOpen(true)}>
                <Edit2 size={14} /> Edit
              </button>
              <button id="profile-add-rel" className="btn btn-ghost btn-sm" onClick={() => setAddRelOpen(true)}>
                <UserPlus size={14} /> Add Relation
              </button>
              {!confirmDelete ? (
                <button id="profile-delete" className="btn btn-danger btn-sm" onClick={() => setConfirmDelete(true)}>
                  <Trash2 size={14} /> Delete
                </button>
              ) : (
                <div className="flex gap-1">
                  <button id="profile-delete-confirm" className="btn btn-danger btn-sm" onClick={handleDelete}>
                    Confirm
                  </button>
                  <button id="profile-delete-cancel" className="btn btn-ghost btn-sm" onClick={() => setConfirmDelete(false)}>
                    Cancel
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Body */}
        <div className="profile-body">
          {/* Bio */}
          {member.bio && (
            <div>
              <div className="profile-section-title">About</div>
              <p className="text-sm" style={{ lineHeight: 1.7 }}>{member.bio}</p>
            </div>
          )}

          {/* Details */}
          <div>
            <div className="profile-section-title">Details</div>
            <div className="flex-col gap-2">
              {member.birthDate && (
                <div className="flex items-center gap-3 text-sm">
                  <Calendar size={14} style={{ color: 'var(--clr-accent-1)', flexShrink: 0 }} />
                  <span>Born {formatDate(member.birthDate)}{member.birthPlace && ` in ${member.birthPlace}`}</span>
                </div>
              )}
              {!member.isLiving && member.deathDate && (
                <div className="flex items-center gap-3 text-sm">
                  <Calendar size={14} style={{ color: 'var(--txt-muted)', flexShrink: 0 }} />
                  <span>Died {formatDate(member.deathDate)}</span>
                </div>
              )}
              {member.occupation && (
                <div className="flex items-center gap-3 text-sm">
                  <Briefcase size={14} style={{ color: 'var(--clr-accent-1)', flexShrink: 0 }} />
                  <span>{member.occupation}</span>
                </div>
              )}
              {(member.contact?.city || member.contact?.country) && (
                <div className="flex items-center gap-3 text-sm">
                  <MapPin size={14} style={{ color: 'var(--clr-accent-1)', flexShrink: 0 }} />
                  <span>{[member.contact.city, member.contact.country].filter(Boolean).join(', ')}</span>
                </div>
              )}
              {member.bloodGroup && (
                <div className="flex items-center gap-3 text-sm">
                  <Droplets size={14} style={{ color: '#b85450', flexShrink: 0 }} />
                  <span>Blood Group: <strong>{member.bloodGroup}</strong></span>
                </div>
              )}
            </div>
          </div>

          {/* PII — admin only */}
          {isAdmin && (member.contact?.email || member.contact?.phone) && (
            <div>
              <div className="profile-section-title">🔒 Contact (Admin Only)</div>
              <div className="flex-col gap-2">
                {member.contact?.email && (
                  <div className="flex items-center gap-3 text-sm">
                    <Mail size={14} style={{ color: 'var(--clr-accent-1)', flexShrink: 0 }} />
                    <a href={`mailto:${member.contact.email}`}>{member.contact.email}</a>
                  </div>
                )}
                {member.contact?.phone && (
                  <div className="flex items-center gap-3 text-sm">
                    <Phone size={14} style={{ color: 'var(--clr-accent-1)', flexShrink: 0 }} />
                    <a href={`tel:${member.contact.phone}`}>{member.contact.phone}</a>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Relationships */}
          <RelRow label="Parents" rels={parents} />
          <RelRow label="Children" rels={children} />
          <RelRow label="Spouses / Partners" rels={spouses} />
          <RelRow label="Siblings" rels={siblings} />

          {rels.length === 0 && (
            <div style={{ color: 'var(--txt-muted)', fontSize: '0.85rem', textAlign: 'center', padding: '12px 0' }}>
              No relationships recorded yet.
              {isAdmin && (
                <button
                  id="profile-add-first-rel"
                  className="btn btn-ghost btn-sm"
                  style={{ display: 'block', margin: '8px auto 0' }}
                  onClick={() => setAddRelOpen(true)}
                >
                  <UserPlus size={14} /> Add Relationship
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {editOpen && <MemberForm editMember={member} onClose={() => setEditOpen(false)} />}
      {addRelOpen && (
        <RelationshipForm
          fromMemberId={memberId}
          onClose={() => setAddRelOpen(false)}
        />
      )}
    </>
  );
}
