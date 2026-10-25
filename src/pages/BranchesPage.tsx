// Branches management page
import React, { useState } from 'react';
import { Plus, X, Edit2, Trash2, GitBranch, Users } from 'lucide-react';
import { useAppStore, saveBranch, deleteBranchFromDB } from '../store';
import { newId, now, getNextBranchColor, BRANCH_COLORS } from '../utils';
import type { Branch } from '../types';

function BranchForm({ editBranch, onClose }: { editBranch?: Branch; onClose: () => void }) {
  const { state, dispatch } = useAppStore();
  const [name, setName]         = useState(editBranch?.name ?? '');
  const [desc, setDesc]         = useState(editBranch?.description ?? '');
  const [origin, setOrigin]     = useState(editBranch?.originLocation ?? '');
  const [color, setColor]       = useState(
    editBranch?.colorCode ?? getNextBranchColor(state.branches.map(b => b.colorCode))
  );
  const [saving, setSaving]     = useState(false);

  const handleSave = async () => {
    if (!name.trim()) return;
    setSaving(true);
    const branch: Branch = {
      id: editBranch?.id ?? newId(),
      name: name.trim(),
      description: desc.trim() || undefined,
      originLocation: origin.trim() || undefined,
      colorCode: color,
      rootPersonId: editBranch?.rootPersonId,
      createdAt: editBranch?.createdAt ?? now(),
    };
    await saveBranch(branch, dispatch);
    setSaving(false);
    onClose();
  };

  return (
    <div className="overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h3>{editBranch ? 'Edit Branch' : 'Create Branch'}</h3>
          <button id="branch-form-close" className="btn btn-ghost btn-icon" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <div className="flex-col gap-4">
          <div className="form-group">
            <label className="form-label">Branch Name *</label>
            <input id="branch-name" className="input" placeholder="e.g. Vadakkedath Branch"
              value={name} onChange={e => setName(e.target.value)} autoFocus />
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea id="branch-desc" className="textarea input"
              placeholder="Brief description of this branch…"
              value={desc} onChange={e => setDesc(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Origin Location</label>
            <input id="branch-origin" className="input" placeholder="e.g. Kerala, India"
              value={origin} onChange={e => setOrigin(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Branch Color</label>
            <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
              {BRANCH_COLORS.map(c => (
                <button
                  key={c}
                  id={`branch-color-${c.replace('#', '')}`}
                  onClick={() => setColor(c)}
                  style={{
                    width: 32, height: 32, borderRadius: '50%',
                    background: c, border: `3px solid ${color === c ? '#fff' : 'transparent'}`,
                    cursor: 'pointer', transition: 'all 0.15s',
                  }}
                />
              ))}
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button id="branch-form-cancel" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button id="branch-form-save" className="btn btn-primary" onClick={handleSave} disabled={saving || !name.trim()}>
            {saving ? 'Saving…' : editBranch ? 'Save Changes' : 'Create Branch'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function BranchesPage() {
  const { state, dispatch } = useAppStore();
  const isAdmin = state.authLevel === 'admin';
  const [showForm, setShowForm]   = useState(false);
  const [editBranch, setEditBranch] = useState<Branch | undefined>();
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const getMemberCount = (branchId: string) =>
    state.members.filter(m => m.branchId === branchId).length;

  const handleDelete = async (id: string) => {
    await deleteBranchFromDB(id, dispatch);
    setConfirmId(null);
  };

  return (
    <div className="page-content">
      <div className="flex items-center justify-between" style={{ marginBottom: 24 }}>
        <div>
          <h1 style={{ marginBottom: 4 }}>Family Branches</h1>
          <p className="text-sm text-muted">
            Manage sub-family branches — each branch can be independent or linked to the main tree.
          </p>
        </div>
        {isAdmin && (
          <button id="branch-add" className="btn btn-primary" onClick={() => { setEditBranch(undefined); setShowForm(true); }}>
            <Plus size={16} /> Create Branch
          </button>
        )}
      </div>

      {state.branches.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">
            <GitBranch size={32} style={{ opacity: 0.4 }} />
          </div>
          <h3>No branches yet</h3>
          <p>Create branches to organise your family into distinct groups or lineages.</p>
          {isAdmin && (
            <button id="branch-add-first" className="btn btn-primary" onClick={() => setShowForm(true)}>
              <Plus size={16} /> Create First Branch
            </button>
          )}
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
          {state.branches.map(branch => {
            const count = getMemberCount(branch.id);
            return (
              <div key={branch.id} id={`branch-card-${branch.id}`} className="card" style={{
                borderLeft: `4px solid ${branch.colorCode}`,
                position: 'relative',
              }}>
                <div className="flex items-center gap-3" style={{ marginBottom: 12 }}>
                  <div style={{
                    width: 40, height: 40, borderRadius: 'var(--r-md)',
                    background: branch.colorCode + '22',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    flexShrink: 0,
                  }}>
                    <GitBranch size={20} style={{ color: branch.colorCode }} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <h4 className="truncate">{branch.name}</h4>
                    {branch.originLocation && (
                      <p className="text-xs text-muted">📍 {branch.originLocation}</p>
                    )}
                  </div>
                </div>

                {branch.description && (
                  <p className="text-sm" style={{ marginBottom: 12 }}>{branch.description}</p>
                )}

                <div className="flex items-center gap-2" style={{ marginBottom: 12 }}>
                  <Users size={13} style={{ color: 'var(--txt-muted)' }} />
                  <span className="text-sm text-muted">{count} member{count !== 1 ? 's' : ''}</span>
                </div>

                {isAdmin && (
                  <div className="flex gap-2">
                    <button
                      id={`branch-edit-${branch.id}`}
                      className="btn btn-ghost btn-sm"
                      onClick={() => { setEditBranch(branch); setShowForm(true); }}
                    >
                      <Edit2 size={13} /> Edit
                    </button>
                    {confirmId === branch.id ? (
                      <div className="flex gap-1">
                        <button id={`branch-delete-confirm-${branch.id}`} className="btn btn-danger btn-sm" onClick={() => handleDelete(branch.id)}>Confirm</button>
                        <button id={`branch-delete-cancel-${branch.id}`} className="btn btn-ghost btn-sm" onClick={() => setConfirmId(null)}>Cancel</button>
                      </div>
                    ) : (
                      <button
                        id={`branch-delete-${branch.id}`}
                        className="btn btn-danger btn-sm"
                        onClick={() => setConfirmId(branch.id)}
                        disabled={count > 0}
                        title={count > 0 ? 'Move all members out before deleting' : 'Delete branch'}
                      >
                        <Trash2 size={13} /> Delete
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {showForm && (
        <BranchForm
          editBranch={editBranch}
          onClose={() => { setShowForm(false); setEditBranch(undefined); }}
        />
      )}
    </div>
  );
}
