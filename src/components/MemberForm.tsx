// Member form modal — add/edit members + relationship wizard
import React, { useState, useEffect } from 'react';
import { X, UserPlus } from 'lucide-react';
import { useAppStore, saveMember, saveRelationship } from '../store';
import { newId, now, randomAvatarColor } from '../utils';
import type { Member, Relationship, RelationType, Gender } from '../types';

interface MemberFormProps {
  editMember?: Member;
  defaultRelation?: { toMemberId: string; type: RelationType };
  onClose: () => void;
}

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];
const RELATION_OPTIONS: { value: RelationType; label: string }[] = [
  { value: 'parent_child', label: 'Parent → Child (this person is the child)' },
  { value: 'spouse',       label: 'Spouse / Partner' },
  { value: 'adopted_child',label: 'Adopted Child' },
  { value: 'sibling',      label: 'Sibling' },
];

export function MemberForm({ editMember, defaultRelation, onClose }: MemberFormProps) {
  const { state, dispatch } = useAppStore();
  const isAdmin = state.authLevel === 'admin';
  if (!isAdmin) return null;

  const [form, setForm] = useState<Partial<Member>>({
    firstName: '',
    lastName: '',
    maidenName: '',
    gender: 'unknown',
    birthDate: '',
    birthPlace: '',
    deathDate: '',
    isLiving: true,
    branchId: state.branches[0]?.id ?? '',
    bio: '',
    occupation: '',
    education: '',
    bloodGroup: '',
    avatarColor: randomAvatarColor(),
    contact: { email: '', phone: '', city: '', country: '' },
    role: 'member',
    ...editMember,
  });

  // Relationship
  const [addRelation, setAddRelation] = useState(!!defaultRelation);
  const [relToId, setRelToId] = useState(defaultRelation?.toMemberId ?? '');
  const [relType, setRelType] = useState<RelationType>(defaultRelation?.type ?? 'parent_child');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (field: keyof Member, value: unknown) =>
    setForm(f => ({ ...f, [field]: value }));
  const setContact = (field: string, value: string) =>
    setForm(f => ({ ...f, contact: { ...f.contact, [field]: value } }));

  const handleSave = async () => {
    if (!form.firstName?.trim()) { setError('First name is required'); return; }
    if (!form.branchId) { setError('Please select a branch'); return; }
    setSaving(true);
    setError('');

    const now_ = now();
    const member: Member = {
      id: editMember?.id ?? newId(),
      firstName: form.firstName!.trim(),
      lastName: form.lastName?.trim() ?? '',
      maidenName: form.maidenName?.trim(),
      gender: (form.gender as Gender) ?? 'unknown',
      birthDate: form.birthDate || undefined,
      birthPlace: form.birthPlace?.trim() || undefined,
      deathDate: form.deathDate || undefined,
      isLiving: form.isLiving ?? true,
      branchId: form.branchId!,
      bio: form.bio?.trim() || undefined,
      occupation: form.occupation?.trim() || undefined,
      education: form.education?.trim() || undefined,
      bloodGroup: form.bloodGroup || undefined,
      avatarColor: form.avatarColor ?? randomAvatarColor(),
      avatarUrl: form.avatarUrl,
      contact: form.contact,
      role: form.role ?? 'member',
      createdAt: editMember?.createdAt ?? now_,
      updatedAt: now_,
    };

    await saveMember(member, dispatch);

    if (addRelation && relToId && !editMember) {
      const rel: Relationship = {
        id: newId(),
        personAId: relToId,
        personBId: member.id,
        type: relType,
        createdAt: now_,
      };
      await saveRelationship(rel, dispatch);
    }

    setSaving(false);
    onClose();
  };

  const otherMembers = state.members.filter(m => m.id !== editMember?.id);

  return (
    <div className="overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal modal-wide">
        <div className="modal-header">
          <div>
            <h3>{editMember ? 'Edit Member' : 'Add Family Member'}</h3>
            <p className="text-sm text-muted" style={{ marginTop: 2 }}>
              {editMember ? 'Update member details' : 'Add a new member to the family tree'}
            </p>
          </div>
          <button id="member-form-close" className="btn btn-ghost btn-icon" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="flex-col gap-4">
          {/* Name row */}
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">First Name *</label>
              <input id="member-firstname" className="input" placeholder="First name"
                value={form.firstName} onChange={e => set('firstName', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Last Name</label>
              <input id="member-lastname" className="input" placeholder="Last name"
                value={form.lastName} onChange={e => set('lastName', e.target.value)} />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Maiden Name</label>
              <input id="member-maiden" className="input" placeholder="If applicable"
                value={form.maidenName} onChange={e => set('maidenName', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Gender</label>
              <select id="member-gender" className="select input"
                value={form.gender} onChange={e => set('gender', e.target.value)}>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
                <option value="unknown">Unknown</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Date of Birth</label>
              <input id="member-dob" className="input" type="date"
                value={form.birthDate} onChange={e => set('birthDate', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Birth Place</label>
              <input id="member-birthplace" className="input" placeholder="City, Country"
                value={form.birthPlace} onChange={e => set('birthPlace', e.target.value)} />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Living?</label>
              <select id="member-living" className="select input"
                value={form.isLiving ? 'yes' : 'no'}
                onChange={e => set('isLiving', e.target.value === 'yes')}>
                <option value="yes">Yes — Living</option>
                <option value="no">No — Deceased</option>
              </select>
            </div>
            {!form.isLiving && (
              <div className="form-group">
                <label className="form-label">Date of Death</label>
                <input id="member-dod" className="input" type="date"
                  value={form.deathDate} onChange={e => set('deathDate', e.target.value)} />
              </div>
            )}
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Branch *</label>
              <select id="member-branch" className="select input"
                value={form.branchId} onChange={e => set('branchId', e.target.value)}>
                {state.branches.map(b => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Blood Group</label>
              <select id="member-blood" className="select input"
                value={form.bloodGroup} onChange={e => set('bloodGroup', e.target.value)}>
                <option value="">— Unknown —</option>
                {BLOOD_GROUPS.map(bg => <option key={bg} value={bg}>{bg}</option>)}
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Occupation</label>
              <input id="member-occupation" className="input" placeholder="Profession"
                value={form.occupation} onChange={e => set('occupation', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Education</label>
              <input id="member-education" className="input" placeholder="Highest qualification"
                value={form.education} onChange={e => set('education', e.target.value)} />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Bio / Notes</label>
            <textarea id="member-bio" className="textarea input"
              placeholder="Short biography or notes about this person…"
              value={form.bio} onChange={e => set('bio', e.target.value)} />
          </div>

          {/* Contact — admin only, hidden from viewers */}
          <div style={{ background: 'var(--clr-bg-3)', borderRadius: 'var(--r-md)', padding: '16px' }}>
            <p className="form-label" style={{ marginBottom: 12 }}>
              🔒 Contact Info (Admin-only, hidden from viewers)
            </p>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Email</label>
                <input id="member-email" className="input" type="email" placeholder="Email address"
                  value={form.contact?.email} onChange={e => setContact('email', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input id="member-phone" className="input" type="tel" placeholder="+91 xxxxx xxxxx"
                  value={form.contact?.phone} onChange={e => setContact('phone', e.target.value)} />
              </div>
            </div>
            <div className="form-row" style={{ marginTop: 12 }}>
              <div className="form-group">
                <label className="form-label">City</label>
                <input id="member-city" className="input" placeholder="Current city"
                  value={form.contact?.city} onChange={e => setContact('city', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Country</label>
                <input id="member-country" className="input" placeholder="Country"
                  value={form.contact?.country} onChange={e => setContact('country', e.target.value)} />
              </div>
            </div>
          </div>

          {/* Relationship wizard — only for new members */}
          {!editMember && (
            <div style={{ background: 'var(--clr-bg-3)', borderRadius: 'var(--r-md)', padding: '16px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                <input
                  id="member-add-relation-toggle"
                  type="checkbox"
                  checked={addRelation}
                  onChange={e => setAddRelation(e.target.checked)}
                  style={{ accentColor: 'var(--clr-accent-1)', width: 16, height: 16 }}
                />
                <span className="form-label" style={{ marginBottom: 0 }}>
                  Link to existing family member
                </span>
              </label>

              {addRelation && (
                <div className="form-row" style={{ marginTop: 12 }}>
                  <div className="form-group">
                    <label className="form-label">Related To</label>
                    <select id="member-rel-to" className="select input"
                      value={relToId} onChange={e => setRelToId(e.target.value)}>
                      <option value="">— Select member —</option>
                      {otherMembers.map(m => (
                        <option key={m.id} value={m.id}>
                          {m.firstName} {m.lastName}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Relationship (new person is…)</label>
                    <select id="member-rel-type" className="select input"
                      value={relType} onChange={e => setRelType(e.target.value as RelationType)}>
                      {RELATION_OPTIONS.map(r => (
                        <option key={r.value} value={r.value}>{r.label}</option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {error && <p style={{ color: '#ff8070', fontSize: '0.83rem', marginTop: 8 }}>{error}</p>}

        <div className="modal-footer">
          <button id="member-form-cancel" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button id="member-form-save" className="btn btn-primary" onClick={handleSave} disabled={saving}>
            <UserPlus size={16} />
            {saving ? 'Saving…' : editMember ? 'Save Changes' : 'Add Member'}
          </button>
        </div>
      </div>
    </div>
  );
}
