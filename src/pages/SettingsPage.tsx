// Settings page — family name, passcode change, kinship finder, data backup/restore
import React, { useState } from 'react';
import {
  Settings, Lock, Download, Upload, Trash2, Search,
  RefreshCw, ShieldCheck, AlertTriangle
} from 'lucide-react';
import { useAppStore, saveSettings } from '../store';
import { hashPin, verifyPin, findKinshipPath, exportJSON, now } from '../utils';
import type { AppSettings } from '../types';
import { db } from '../db';

export function SettingsPage() {
  const { state, dispatch } = useAppStore();
  const isAdmin = state.authLevel === 'admin';
  const settings = state.settings!;

  // Change passcodes
  const [viewPass, setViewPass]   = useState('');
  const [newAdminPin, setNewAdminPin] = useState('');
  const [currentPin, setCurrentPin] = useState('');
  const [familyName, setFamilyName] = useState(settings.familyName);
  const [saveMsg, setSaveMsg]     = useState('');

  // Kinship finder
  const [kinA, setKinA] = useState('');
  const [kinB, setKinB] = useState('');
  const [kinResult, setKinResult] = useState<string | null>(null);

  // Restore
  const [restoring, setRestoring] = useState(false);

  const handleSaveSettings = async () => {
    if (!verifyPin(currentPin, settings.adminPin)) {
      setSaveMsg('❌ Current admin PIN is incorrect');
      return;
    }
    const updated: AppSettings = {
      ...settings,
      familyName: familyName.trim() || settings.familyName,
      familyViewPasscode: viewPass ? hashPin(viewPass) : settings.familyViewPasscode,
      adminPin: newAdminPin ? hashPin(newAdminPin) : settings.adminPin,
    };
    await saveSettings(updated, dispatch);
    setSaveMsg('✅ Settings saved!');
    setViewPass(''); setNewAdminPin(''); setCurrentPin('');
    setTimeout(() => setSaveMsg(''), 3000);
  };

  const handleKinship = () => {
    if (!kinA || !kinB) return;
    const result = findKinshipPath(kinA, kinB, state.relationships, state.members);
    setKinResult(result ? result.description : 'No connection found between these members.');
  };

  const handleExportBackup = () => {
    exportJSON({
      exportedAt: now(),
      familyName: settings.familyName,
      members: state.members,
      relationships: state.relationships,
      branches: state.branches,
      history: state.history,
    }, `family_backup_${new Date().toISOString().split('T')[0]}.json`);
  };

  const handleImportRestore = async (file: File) => {
    try {
      setRestoring(true);
      const text = await file.text();
      const data = JSON.parse(text);
      if (data.members) await db.members.bulkPut(data.members);
      if (data.relationships) await db.relationships.bulkPut(data.relationships);
      if (data.branches) await db.branches.bulkPut(data.branches);
      if (data.history) await db.history.bulkPut(data.history);
      window.location.reload();
    } catch (e) {
      alert('Failed to import: invalid file format.');
    } finally {
      setRestoring(false);
    }
  };

  const Section = ({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) => (
    <div className="card" style={{ marginBottom: 20 }}>
      <div className="flex items-center gap-3" style={{ marginBottom: 20 }}>
        <div style={{
          width: 36, height: 36, borderRadius: 'var(--r-md)',
          background: 'var(--clr-accent-grd)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexShrink: 0,
        }}>
          {icon}
        </div>
        <h3 style={{ margin: 0 }}>{title}</h3>
      </div>
      {children}
    </div>
  );

  return (
    <div className="page-content" style={{ maxWidth: 680 }}>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ marginBottom: 4 }}>Settings</h1>
        <p className="text-sm text-muted">Manage your family portal configuration</p>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: 12, marginBottom: 24 }}>
        {[
          { label: 'Members', value: state.members.length },
          { label: 'Relationships', value: state.relationships.length },
          { label: 'Branches', value: state.branches.length },
          { label: 'History Events', value: state.history.length },
        ].map(s => (
          <div key={s.label} className="card" style={{ textAlign: 'center', padding: 16 }}>
            <div style={{ fontSize: '1.8rem', fontFamily: 'var(--font-heading)', fontWeight: 700, color: 'var(--clr-accent-1)' }}>
              {s.value}
            </div>
            <div className="text-xs text-muted" style={{ marginTop: 2 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Security — admin only */}
      {isAdmin && (
        <Section title="Security & Access" icon={<Lock size={18} color="#1a1208" />}>
          <div className="flex-col gap-4">
            <div className="form-group">
              <label className="form-label">Family Name</label>
              <input id="settings-family-name" className="input" value={familyName}
                onChange={e => setFamilyName(e.target.value)} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">New View Passcode</label>
                <input id="settings-view-pass" className="input" type="password" placeholder="Leave blank to keep"
                  value={viewPass} onChange={e => setViewPass(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">New Admin PIN</label>
                <input id="settings-admin-pin" className="input" type="password" placeholder="Leave blank to keep"
                  value={newAdminPin} onChange={e => setNewAdminPin(e.target.value)} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Current Admin PIN (required to save)</label>
              <input id="settings-current-pin" className="input" type="password" placeholder="Enter current PIN to confirm"
                value={currentPin} onChange={e => setCurrentPin(e.target.value)} />
            </div>
            {saveMsg && <p style={{ color: saveMsg.startsWith('✅') ? 'var(--clr-accent-1)' : '#ff8070', fontSize: '0.85rem' }}>{saveMsg}</p>}
            <button id="settings-save" className="btn btn-primary" style={{ alignSelf: 'flex-start' }} onClick={handleSaveSettings}>
              <ShieldCheck size={15} /> Save Settings
            </button>
          </div>
        </Section>
      )}

      {/* Kinship Finder */}
      <Section title="Kinship Finder" icon={<Search size={18} color="#1a1208" />}>
        <p className="text-sm" style={{ marginBottom: 16 }}>
          Discover how any two family members are related using the shortest connection path.
        </p>
        <div className="form-row" style={{ marginBottom: 12 }}>
          <div className="form-group">
            <label className="form-label">Person A</label>
            <select id="kinship-a" className="select input" value={kinA} onChange={e => setKinA(e.target.value)}>
              <option value="">— Select —</option>
              {state.members.map(m => <option key={m.id} value={m.id}>{m.firstName} {m.lastName}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Person B</label>
            <select id="kinship-b" className="select input" value={kinB} onChange={e => setKinB(e.target.value)}>
              <option value="">— Select —</option>
              {state.members.map(m => <option key={m.id} value={m.id}>{m.firstName} {m.lastName}</option>)}
            </select>
          </div>
        </div>
        <button id="kinship-find" className="btn btn-primary" onClick={handleKinship} disabled={!kinA || !kinB}>
          Find Connection
        </button>
        {kinResult && (
          <div style={{
            marginTop: 16, padding: '12px 16px',
            background: 'var(--clr-bg-3)', borderRadius: 'var(--r-md)',
            border: '1px solid var(--clr-border)',
            fontSize: '0.88rem', lineHeight: 1.6,
          }}>
            {kinResult}
          </div>
        )}
      </Section>

      {/* Data Management */}
      <Section title="Data Management" icon={<Download size={18} color="#1a1208" />}>
        <div className="flex gap-3" style={{ flexWrap: 'wrap' }}>
          <button id="settings-export" className="btn btn-ghost" onClick={handleExportBackup}>
            <Download size={15} /> Export Backup (JSON)
          </button>
          <label id="settings-import-label" className="btn btn-ghost" style={{ cursor: 'pointer' }}>
            <Upload size={15} /> Import / Restore
            <input
              id="settings-import"
              type="file"
              accept=".json"
              style={{ display: 'none' }}
              onChange={e => e.target.files?.[0] && handleImportRestore(e.target.files[0])}
            />
          </label>
        </div>
        {restoring && <p className="text-sm text-muted" style={{ marginTop: 8 }}>Restoring data…</p>}
        <div style={{
          marginTop: 16, padding: '12px 16px',
          background: '#b8504415', border: '1px solid #b8504440',
          borderRadius: 'var(--r-md)', display: 'flex', gap: 10, alignItems: 'flex-start',
        }}>
          <AlertTriangle size={15} style={{ color: '#ff8070', flexShrink: 0, marginTop: 2 }} />
          <p className="text-xs" style={{ color: 'var(--txt-secondary)', lineHeight: 1.6 }}>
            All data is stored locally in your browser's IndexedDB. Exporting a backup JSON file is recommended
            before switching devices or clearing browser data. Importing will merge (not overwrite) existing records.
          </p>
        </div>
      </Section>
    </div>
  );
}
