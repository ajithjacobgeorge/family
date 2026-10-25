// Setup wizard shown on first launch
import React, { useState } from 'react';
import { TreePine, Lock, Users } from 'lucide-react';
import { useAppStore, saveSettings, saveBranch } from '../store';
import { hashPin, newId, now, BRANCH_COLORS } from '../utils';
import type { AppSettings, Branch } from '../types';

export function SetupWizard() {
  const { dispatch } = useAppStore();
  const [step, setStep] = useState(0);
  const [familyName, setFamilyName] = useState('');
  const [viewPass, setViewPass] = useState('');
  const [adminPin, setAdminPin] = useState('');
  const [firstBranch, setFirstBranch] = useState('Main Family');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleFinish = async () => {
    setError('');
    if (!familyName.trim()) { setError('Family name is required'); return; }
    if (viewPass.length < 4) { setError('View passcode must be at least 4 characters'); return; }
    if (adminPin.length < 4) { setError('Admin PIN must be at least 4 digits'); return; }

    setSaving(true);
    const settings: AppSettings = {
      familyName: familyName.trim(),
      familyViewPasscode: hashPin(viewPass),
      adminPin: hashPin(adminPin),
      isSetup: true,
      createdAt: now(),
    };
    const branch: Branch = {
      id: newId(),
      name: firstBranch.trim() || 'Main Family',
      colorCode: BRANCH_COLORS[0],
      createdAt: now(),
    };
    await saveSettings(settings, dispatch);
    await saveBranch(branch, dispatch);
    setSaving(false);
  };

  const steps = [
    {
      title: 'Name Your Family',
      icon: <TreePine size={28} />,
      content: (
        <div className="form-group" style={{ marginTop: 24 }}>
          <label className="form-label">Family Name</label>
          <input
            id="setup-family-name"
            className="input"
            placeholder="e.g. The Menon Family"
            value={familyName}
            onChange={e => setFamilyName(e.target.value)}
            autoFocus
          />
          <label className="form-label" style={{ marginTop: 12 }}>First Branch Name</label>
          <input
            id="setup-first-branch"
            className="input"
            placeholder="e.g. Main Lineage"
            value={firstBranch}
            onChange={e => setFirstBranch(e.target.value)}
          />
        </div>
      ),
    },
    {
      title: 'Set View Passcode',
      icon: <Users size={28} />,
      content: (
        <div className="flex-col gap-3" style={{ marginTop: 24 }}>
          <p className="text-sm" style={{ color: 'var(--txt-secondary)', lineHeight: 1.6 }}>
            Family members enter this passcode to view the tree and directory.
            <br /><strong style={{ color: 'var(--txt-primary)' }}>PII data</strong> (contacts, email, phone) will be hidden.
          </p>
          <div className="form-group" style={{ marginTop: 8 }}>
            <label className="form-label">View Passcode (min 4 chars)</label>
            <input
              id="setup-view-pass"
              className="input"
              type="password"
              placeholder="Family view password"
              value={viewPass}
              onChange={e => setViewPass(e.target.value)}
              autoFocus
            />
          </div>
        </div>
      ),
    },
    {
      title: 'Set Admin PIN',
      icon: <Lock size={28} />,
      content: (
        <div className="flex-col gap-3" style={{ marginTop: 24 }}>
          <p className="text-sm" style={{ color: 'var(--txt-secondary)', lineHeight: 1.6 }}>
            The Admin PIN unlocks full edit capabilities: add, modify, or remove members, branches, and history.
          </p>
          <div className="form-group" style={{ marginTop: 8 }}>
            <label className="form-label">Admin PIN (min 4 digits)</label>
            <input
              id="setup-admin-pin"
              className="input"
              type="password"
              placeholder="Secure admin PIN"
              value={adminPin}
              onChange={e => setAdminPin(e.target.value)}
              autoFocus
            />
          </div>
        </div>
      ),
    },
  ];

  const isLast = step === steps.length - 1;

  return (
    <div className="auth-screen">
      <div className="auth-card" style={{ maxWidth: 480 }}>
        <div className="auth-logo">
          <TreePine size={36} color="#1a1208" />
        </div>
        <h2 className="gradient-text" style={{ marginBottom: 4 }}>Welcome!</h2>
        <p className="text-sm text-muted" style={{ marginBottom: 24 }}>
          Let's set up your Family Heritage Portal
        </p>

        {/* Step indicators */}
        <div className="flex items-center gap-2" style={{ justifyContent: 'center', marginBottom: 8 }}>
          {steps.map((_, i) => (
            <div
              key={i}
              style={{
                width: i === step ? 24 : 8,
                height: 8,
                borderRadius: 'var(--r-full)',
                background: i === step ? 'var(--clr-accent-1)' : 'var(--clr-border)',
                transition: 'all 0.3s ease',
              }}
            />
          ))}
        </div>

        <div style={{ minHeight: 180 }}>
          <div className="flex items-center gap-3" style={{ marginBottom: 4, color: 'var(--clr-accent-1)', justifyContent: 'center' }}>
            {steps[step].icon}
          </div>
          <h3 style={{ textAlign: 'center' }}>{steps[step].title}</h3>
          {steps[step].content}
        </div>

        {error && (
          <p style={{ color: '#ff8070', fontSize: '0.83rem', marginTop: 8 }}>{error}</p>
        )}

        <div className="flex gap-3" style={{ marginTop: 24, justifyContent: 'center' }}>
          {step > 0 && (
            <button id="setup-back" className="btn btn-ghost" onClick={() => setStep(s => s - 1)}>
              Back
            </button>
          )}
          {isLast ? (
            <button id="setup-finish" className="btn btn-primary" onClick={handleFinish} disabled={saving}>
              {saving ? 'Saving…' : 'Finish Setup'}
            </button>
          ) : (
            <button id="setup-next" className="btn btn-primary" onClick={() => {
              setError('');
              if (step === 0 && !familyName.trim()) { setError('Please enter a family name'); return; }
              setStep(s => s + 1);
            }}>
              Next
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
