// Login screen with viewer / admin mode selection
import React, { useState } from 'react';
import { TreePine, Eye, ShieldCheck } from 'lucide-react';
import { useAppStore } from '../store';
import { verifyPin } from '../utils';

export function LoginScreen() {
  const { state, dispatch } = useAppStore();
  const [mode, setMode] = useState<'viewer' | 'admin'>('viewer');
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState('');
  const [shaking, setShaking] = useState(false);

  const handleLogin = () => {
    setError('');
    const settings = state.settings!;
    const expected = mode === 'admin' ? settings.adminPin : settings.familyViewPasscode;
    if (verifyPin(passcode, expected)) {
      dispatch({ type: 'SET_AUTH', level: mode });
    } else {
      setError('Incorrect passcode. Please try again.');
      setShaking(true);
      setTimeout(() => setShaking(false), 500);
      setPasscode('');
    }
  };

  return (
    <div className="auth-screen">
      <div
        className="auth-card"
        style={{
          animation: shaking ? 'shake 0.4s ease' : undefined,
        }}
      >
        <style>{`
          @keyframes shake {
            0%, 100% { transform: translateX(0); }
            20%, 60% { transform: translateX(-8px); }
            40%, 80% { transform: translateX(8px); }
          }
        `}</style>
        <div className="auth-logo">
          <TreePine size={36} color="#1a1208" />
        </div>
        <h2 className="gradient-text">{state.settings?.familyName}</h2>
        <p className="text-muted text-sm" style={{ marginBottom: 24, marginTop: 4 }}>
          Family Heritage Portal
        </p>

        {/* Mode toggle */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 8,
            background: 'var(--clr-bg-3)',
            borderRadius: 'var(--r-md)',
            padding: 4,
            marginBottom: 24,
          }}
        >
          {(['viewer', 'admin'] as const).map(m => (
            <button
              key={m}
              id={`login-mode-${m}`}
              onClick={() => { setMode(m); setPasscode(''); setError(''); }}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                padding: '10px 0',
                borderRadius: 'var(--r-sm)',
                border: 'none',
                cursor: 'pointer',
                fontFamily: 'var(--font-body)',
                fontSize: '0.85rem',
                fontWeight: 500,
                transition: 'all 0.2s',
                background: mode === m ? 'var(--clr-accent-grd)' : 'transparent',
                color: mode === m ? '#1a1208' : 'var(--txt-muted)',
              }}
            >
              {m === 'viewer' ? <Eye size={15} /> : <ShieldCheck size={15} />}
              {m === 'viewer' ? 'Family View' : 'Admin Mode'}
            </button>
          ))}
        </div>

        <div className="form-group" style={{ textAlign: 'left' }}>
          <label className="form-label">
            {mode === 'viewer' ? 'Family Passcode' : 'Admin PIN'}
          </label>
          <input
            id="login-passcode"
            className="input"
            type="password"
            placeholder={mode === 'viewer' ? 'Enter family passcode' : 'Enter admin PIN'}
            value={passcode}
            onChange={e => setPasscode(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleLogin()}
            autoFocus
          />
        </div>

        {error && (
          <p style={{ color: '#ff8070', fontSize: '0.83rem', marginTop: 8 }}>{error}</p>
        )}

        <button
          id="login-submit"
          className="btn btn-primary w-full"
          style={{ marginTop: 20, justifyContent: 'center', padding: '12px' }}
          onClick={handleLogin}
        >
          Enter Portal
        </button>

        <p className="text-xs text-muted" style={{ marginTop: 20 }}>
          {mode === 'viewer'
            ? 'Contact info and private details are hidden in family view.'
            : 'Admin mode grants full edit access to all family data.'}
        </p>
      </div>
    </div>
  );
}
