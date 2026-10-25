// Relationship form — add a relationship between two existing members
import React, { useState } from 'react';
import { X, Link2 } from 'lucide-react';
import { useAppStore, saveRelationship } from '../store';
import { newId, now } from '../utils';
import type { Relationship, RelationType } from '../types';

interface RelationshipFormProps {
  fromMemberId: string;
  onClose: () => void;
}

const REL_OPTIONS: { value: RelationType; label: string }[] = [
  { value: 'parent_child',  label: 'Parent → Child (selected person is the child)' },
  { value: 'spouse',        label: 'Spouse / Partner' },
  { value: 'adopted_child', label: 'Adopted Child (selected is child)' },
  { value: 'sibling',       label: 'Sibling' },
];

export function RelationshipForm({ fromMemberId, onClose }: RelationshipFormProps) {
  const { state, dispatch } = useAppStore();
  const [toId, setToId] = useState('');
  const [type, setType] = useState<RelationType>('parent_child');
  const [startDate, setStartDate] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const fromMember = state.members.find(m => m.id === fromMemberId);
  const others = state.members.filter(m => m.id !== fromMemberId);

  const handleSave = async () => {
    if (!toId) { setError('Please select the related member'); return; }
    // Check duplicate
    const exists = state.relationships.some(
      r => (r.personAId === fromMemberId && r.personBId === toId) ||
           (r.personAId === toId && r.personBId === fromMemberId)
    );
    if (exists) { setError('This relationship already exists'); return; }

    setSaving(true);
    const rel: Relationship = {
      id: newId(),
      personAId: fromMemberId,
      personBId: toId,
      type,
      startDate: startDate || undefined,
      notes: notes.trim() || undefined,
      createdAt: now(),
    };
    await saveRelationship(rel, dispatch);
    setSaving(false);
    onClose();
  };

  return (
    <div className="overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <div>
            <h3>Add Relationship</h3>
            <p className="text-sm text-muted" style={{ marginTop: 2 }}>
              Link {fromMember?.firstName} {fromMember?.lastName} to another family member
            </p>
          </div>
          <button id="rel-form-close" className="btn btn-ghost btn-icon" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="flex-col gap-4">
          <div className="form-group">
            <label className="form-label">Related To *</label>
            <select id="rel-form-to" className="select input"
              value={toId} onChange={e => setToId(e.target.value)}>
              <option value="">— Select a member —</option>
              {others.map(m => (
                <option key={m.id} value={m.id}>{m.firstName} {m.lastName}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Relationship Type *</label>
            <select id="rel-form-type" className="select input"
              value={type} onChange={e => setType(e.target.value as RelationType)}>
              {REL_OPTIONS.map(r => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
          </div>

          {type === 'spouse' && (
            <div className="form-group">
              <label className="form-label">Marriage / Union Date</label>
              <input id="rel-form-start" className="input" type="date"
                value={startDate} onChange={e => setStartDate(e.target.value)} />
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Notes (optional)</label>
            <textarea id="rel-form-notes" className="textarea input"
              placeholder="Any historical notes or source references…"
              value={notes} onChange={e => setNotes(e.target.value)} />
          </div>
        </div>

        {error && <p style={{ color: '#ff8070', fontSize: '0.83rem', marginTop: 8 }}>{error}</p>}

        <div className="modal-footer">
          <button id="rel-form-cancel" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button id="rel-form-save" className="btn btn-primary" onClick={handleSave} disabled={saving}>
            <Link2 size={16} />
            {saving ? 'Saving…' : 'Add Relationship'}
          </button>
        </div>
      </div>
    </div>
  );
}
