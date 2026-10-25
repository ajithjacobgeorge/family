// History page — family chronicles and timeline
import React, { useState, useMemo } from 'react';
import { Plus, X, Edit2, Trash2, BookOpen, Globe } from 'lucide-react';
import { useAppStore, saveHistoryEvent, deleteHistoryEvent } from '../store';
import { newId, now, formatDate } from '../utils';
import type { HistoryEvent } from '../types';

function HistoryEventForm({
  targetId,
  targetType,
  editEvent,
  onClose,
}: {
  targetId: string;
  targetType: 'branch' | 'global';
  editEvent?: HistoryEvent;
  onClose: () => void;
}) {
  const { dispatch } = useAppStore();
  const [title, setTitle]   = useState(editEvent?.title ?? '');
  const [content, setContent] = useState(editEvent?.content ?? '');
  const [date, setDate]     = useState(editEvent?.periodDate ?? '');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!title.trim()) return;
    setSaving(true);
    const event: HistoryEvent = {
      id: editEvent?.id ?? newId(),
      targetId,
      targetType,
      title: title.trim(),
      content: content.trim(),
      periodDate: date || undefined,
      createdAt: editEvent?.createdAt ?? now(),
      updatedAt: now(),
    };
    await saveHistoryEvent(event, dispatch);
    setSaving(false);
    onClose();
  };

  return (
    <div className="overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h3>{editEvent ? 'Edit Event' : 'Add History Event'}</h3>
          <button id="history-form-close" className="btn btn-ghost btn-icon" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <div className="flex-col gap-4">
          <div className="form-group">
            <label className="form-label">Event Title *</label>
            <input id="history-title" className="input" placeholder="e.g. Founded the Menon household"
              value={title} onChange={e => setTitle(e.target.value)} autoFocus />
          </div>
          <div className="form-group">
            <label className="form-label">Period / Date</label>
            <input id="history-date" className="input" type="date"
              value={date} onChange={e => setDate(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea id="history-content" className="textarea input" style={{ minHeight: 120 }}
              placeholder="Describe this historical event, story, or milestone…"
              value={content} onChange={e => setContent(e.target.value)} />
          </div>
        </div>
        <div className="modal-footer">
          <button id="history-form-cancel" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button id="history-form-save" className="btn btn-primary" onClick={handleSave} disabled={saving || !title.trim()}>
            {saving ? 'Saving…' : editEvent ? 'Save Changes' : 'Add Event'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function HistoryPage() {
  const { state, dispatch } = useAppStore();
  const isAdmin = state.authLevel === 'admin';
  const [activeTab, setActiveTab] = useState<'global' | string>('global');
  const [showForm, setShowForm]   = useState(false);
  const [editEvent, setEditEvent] = useState<HistoryEvent | undefined>();

  const tabs = [
    { id: 'global', label: 'Family History', icon: <Globe size={14} /> },
    ...state.branches.map(b => ({ id: b.id, label: b.name, icon: <BookOpen size={14} /> })),
  ];

  const events = useMemo(() =>
    state.history
      .filter(h => activeTab === 'global' ? h.targetType === 'global' : h.targetId === activeTab)
      .sort((a, b) => {
        if (a.periodDate && b.periodDate) return a.periodDate.localeCompare(b.periodDate);
        return a.createdAt.localeCompare(b.createdAt);
      }),
    [state.history, activeTab]
  );

  const activeBranch = activeTab !== 'global' ? state.branches.find(b => b.id === activeTab) : null;

  const handleDelete = async (id: string) => {
    await deleteHistoryEvent(id, dispatch);
  };

  return (
    <div className="page-content">
      <div className="flex items-center justify-between" style={{ marginBottom: 24 }}>
        <div>
          <h1 style={{ marginBottom: 4 }}>Heritage Chronicles</h1>
          <p className="text-sm text-muted">Record and explore your family's history and stories</p>
        </div>
        {isAdmin && (
          <button id="history-add" className="btn btn-primary" onClick={() => { setEditEvent(undefined); setShowForm(true); }}>
            <Plus size={16} /> Add Event
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="tabs" style={{ overflowX: 'auto', flexWrap: 'nowrap' }}>
        {tabs.map(t => (
          <button
            key={t.id}
            id={`history-tab-${t.id}`}
            className={`tab flex items-center gap-2${activeTab === t.id ? ' active' : ''}`}
            onClick={() => setActiveTab(t.id)}
            style={{ whiteSpace: 'nowrap' }}
          >
            {t.icon}{t.label}
          </button>
        ))}
      </div>

      {/* Branch description */}
      {activeBranch && (
        <div className="card" style={{ marginBottom: 24, borderLeft: `4px solid ${activeBranch.colorCode}` }}>
          <div className="flex items-center gap-3" style={{ marginBottom: activeBranch.description ? 8 : 0 }}>
            <div style={{ width: 10, height: 10, borderRadius: '50%', background: activeBranch.colorCode }} />
            <h3 style={{ margin: 0 }}>{activeBranch.name}</h3>
          </div>
          {activeBranch.description && <p className="text-sm">{activeBranch.description}</p>}
          {activeBranch.originLocation && (
            <p className="text-sm text-muted" style={{ marginTop: 4 }}>
              📍 Origin: {activeBranch.originLocation}
            </p>
          )}
        </div>
      )}

      {/* Timeline */}
      {events.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">
            <BookOpen size={32} style={{ opacity: 0.4 }} />
          </div>
          <h3>No history recorded yet</h3>
          <p>
            {activeTab === 'global'
              ? 'Start documenting your family\'s origin story, traditions, and milestones.'
              : 'Add historical events specific to this branch.'}
          </p>
          {isAdmin && (
            <button id="history-add-first" className="btn btn-primary" onClick={() => setShowForm(true)}>
              <Plus size={16} /> Add First Event
            </button>
          )}
        </div>
      ) : (
        <div className="timeline">
          {events.map(event => (
            <div key={event.id} className="timeline-item" id={`history-event-${event.id}`}>
              <div className="timeline-dot" />
              <div className="timeline-content">
                <div className="flex items-center justify-between" style={{ marginBottom: 4 }}>
                  {event.periodDate && (
                    <div className="timeline-date">{formatDate(event.periodDate)}</div>
                  )}
                  {isAdmin && (
                    <div className="flex gap-1" style={{ marginLeft: 'auto' }}>
                      <button
                        id={`history-edit-${event.id}`}
                        className="btn btn-ghost btn-icon btn-sm"
                        onClick={() => { setEditEvent(event); setShowForm(true); }}
                        title="Edit"
                      >
                        <Edit2 size={12} />
                      </button>
                      <button
                        id={`history-delete-${event.id}`}
                        className="btn btn-danger btn-icon btn-sm"
                        onClick={() => handleDelete(event.id)}
                        title="Delete"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  )}
                </div>
                <div className="timeline-title">{event.title}</div>
                {event.content && (
                  <p className="text-sm" style={{ marginTop: 6, lineHeight: 1.7 }}>{event.content}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <HistoryEventForm
          targetId={activeTab === 'global' ? 'global' : activeTab}
          targetType={activeTab === 'global' ? 'global' : 'branch'}
          editEvent={editEvent}
          onClose={() => { setShowForm(false); setEditEvent(undefined); }}
        />
      )}
    </div>
  );
}
