
import { useState, useCallback } from 'react';
import apiClient from '@/services/axios';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useAuthStore } from '@/store/authStore';

export default function DeleteAccountModal({ isOpen, onClose }) {
  const [step, setStep] = useState(1); // 1: warning, 2: password, 3: processing, 4: done
  const [confirmText, setConfirmText] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [deletedCounts, setDeletedCounts] = useState(null);
  const navigate = useNavigate();
  const { logout } = useAuth();

  const handleDelete = useCallback(async () => {
    setStep(3);
    setError('');
    try {
      const res = await apiClient.delete('/users/me/delete-account', {
        data: { password },
      });
      setDeletedCounts(res.data.deletedCounts);
      setStep(4);
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        'An error occurred. Please try again.';
      setError(msg);
      setStep(2);
    }
  }, [password]);

  const handleFinish = useCallback(() => {
    useAuthStore.getState().clearAuth();
    if (logout) logout();
    navigate('/', { replace: true });
    onClose();
  }, [logout, navigate, onClose]);

  const resetAndClose = useCallback(() => {
    setStep(1);
    setConfirmText('');
    setPassword('');
    setError('');
    setDeletedCounts(null);
    onClose();
  }, [onClose]);

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0,0,0,0.6)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        backdropFilter: 'blur(4px)',
      }}
      onClick={step < 3 ? resetAndClose : undefined}
    >
      <div
        style={{
          background: '#1e1e2e',
          borderRadius: '16px',
          padding: '24px 20px',
          maxWidth: '480px',
          width: '92%',
          maxHeight: '90vh',
          overflowY: 'auto',
          border: '1px solid rgba(239,68,68,0.3)',
          boxShadow: '0 24px 48px rgba(0,0,0,0.4)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Step 1: Warning */}
        {step === 1 && (
          <>
            <div style={{ textAlign: 'center', marginBottom: '20px' }}>
              <div
                style={{
                  width: '56px',
                  height: '56px',
                  borderRadius: '50%',
                  background: 'rgba(239,68,68,0.15)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 16px',
                  fontSize: '28px',
                }}
              >
                ⚠️
              </div>
              <h2
                style={{
                  color: '#ef4444',
                  fontSize: '20px',
                  fontWeight: '700',
                  margin: '0 0 8px',
                }}
              >
                Delete Your Account
              </h2>
              <p style={{ color: '#94a3b8', fontSize: '14px', margin: 0 }}>
                This action is <strong style={{ color: '#f87171' }}>permanent and irreversible</strong>.
              </p>
            </div>

            <div
              style={{
                background: 'rgba(239,68,68,0.08)',
                border: '1px solid rgba(239,68,68,0.2)',
                borderRadius: '10px',
                padding: '16px',
                marginBottom: '20px',
              }}
            >
              <p
                style={{
                  color: '#fca5a5',
                  fontSize: '13px',
                  fontWeight: '600',
                  margin: '0 0 10px',
                }}
              >
                The following data will be permanently deleted:
              </p>
              <ul
                style={{
                  color: '#e2e8f0',
                  fontSize: '13px',
                  margin: 0,
                  paddingLeft: '18px',
                  lineHeight: '1.8',
                }}
              >
                <li>Your profile and account information</li>
                <li>All messages you sent</li>
                <li>All files you uploaded</li>
                <li>Your friend connections</li>
                <li>Call history and recordings</li>
                <li>Polls, reactions, and threads</li>
                <li>Workspace memberships</li>
              </ul>
            </div>

            <div style={{ marginBottom: '20px' }}>
              <label
                style={{
                  display: 'block',
                  color: '#94a3b8',
                  fontSize: '13px',
                  marginBottom: '6px',
                }}
              >
                Type <strong style={{ color: '#ef4444' }}>DELETE</strong> to confirm:
              </label>
              <input
                type="text"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                placeholder="DELETE"
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  border: '1px solid rgba(255,255,255,0.1)',
                  background: 'rgba(255,255,255,0.05)',
                  color: '#e2e8f0',
                  fontSize: '14px',
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                onClick={resetAndClose}
                style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '8px',
                  border: '1px solid rgba(255,255,255,0.1)',
                  background: 'transparent',
                  color: '#94a3b8',
                  cursor: 'pointer',
                  fontSize: '14px',
                }}
              >
                Cancel
              </button>
              <button
                onClick={() => setStep(2)}
                disabled={confirmText !== 'DELETE'}
                style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '8px',
                  border: 'none',
                  background:
                    confirmText === 'DELETE'
                      ? '#ef4444'
                      : 'rgba(239,68,68,0.3)',
                  color: '#ffffff',
                  cursor:
                    confirmText === 'DELETE' ? 'pointer' : 'not-allowed',
                  fontSize: '14px',
                  fontWeight: '600',
                  opacity: confirmText === 'DELETE' ? 1 : 0.5,
                }}
              >
                Continue
              </button>
            </div>
          </>
        )}

        {/* Step 2: Password confirmation */}
        {step === 2 && (
          <>
            <div style={{ textAlign: 'center', marginBottom: '20px' }}>
              <h2
                style={{
                  color: '#ef4444',
                  fontSize: '18px',
                  fontWeight: '700',
                  margin: '0 0 8px',
                }}
              >
                🔒 Confirm Your Password
              </h2>
              <p style={{ color: '#94a3b8', fontSize: '13px', margin: 0 }}>
                Enter your password to permanently delete your account.
              </p>
            </div>

            {error && (
              <div
                style={{
                  background: 'rgba(239,68,68,0.1)',
                  border: '1px solid rgba(239,68,68,0.3)',
                  borderRadius: '8px',
                  padding: '10px 14px',
                  marginBottom: '16px',
                  color: '#fca5a5',
                  fontSize: '13px',
                }}
              >
                {error}
              </div>
            )}

            <div style={{ marginBottom: '20px' }}>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                autoFocus
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  border: '1px solid rgba(255,255,255,0.1)',
                  background: 'rgba(255,255,255,0.05)',
                  color: '#e2e8f0',
                  fontSize: '14px',
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && password.trim().length >= 6) {
                    handleDelete();
                  }
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                onClick={() => {
                  setStep(1);
                  setError('');
                }}
                style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '8px',
                  border: '1px solid rgba(255,255,255,0.1)',
                  background: 'transparent',
                  color: '#94a3b8',
                  cursor: 'pointer',
                  fontSize: '14px',
                }}
              >
                Back
              </button>
              <button
                onClick={handleDelete}
                disabled={password.trim().length < 6}
                style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '8px',
                  border: 'none',
                  background:
                    password.trim().length >= 6
                      ? '#dc2626'
                      : 'rgba(220,38,38,0.3)',
                  color: '#ffffff',
                  cursor:
                    password.trim().length >= 6 ? 'pointer' : 'not-allowed',
                  fontSize: '14px',
                  fontWeight: '600',
                  opacity: password.trim().length >= 6 ? 1 : 0.5,
                }}
              >
                Delete Permanently
              </button>
            </div>
          </>
        )}

        {/* Step 3: Processing */}
        {step === 3 && (
          <div style={{ textAlign: 'center', padding: '24px 0' }}>
            <div
              style={{
                width: '48px',
                height: '48px',
                border: '3px solid rgba(239,68,68,0.2)',
                borderTop: '3px solid #ef4444',
                borderRadius: '50%',
                animation: 'spin 1s linear infinite',
                margin: '0 auto 20px',
              }}
            />
            <h3 style={{ color: '#e2e8f0', fontSize: '16px', margin: '0 0 8px' }}>
              Deleting your account...
            </h3>
            <p style={{ color: '#94a3b8', fontSize: '13px', margin: 0 }}>
              Removing all your data across the platform. This may take a moment.
            </p>
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
          </div>
        )}

        {/* Step 4: Done */}
        {step === 4 && (
          <div style={{ textAlign: 'center', padding: '16px 0' }}>
            <div
              style={{
                width: '56px',
                height: '56px',
                borderRadius: '50%',
                background: 'rgba(34,197,94,0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 16px',
                fontSize: '28px',
              }}
            >
              ✓
            </div>
            <h3
              style={{
                color: '#22c55e',
                fontSize: '18px',
                fontWeight: '700',
                margin: '0 0 8px',
              }}
            >
              Account Deleted
            </h3>
            <p style={{ color: '#94a3b8', fontSize: '13px', margin: '0 0 12px' }}>
              Your account and all associated data have been permanently removed. A confirmation email has been sent.
            </p>

            {deletedCounts && (
              <div
                style={{
                  background: 'rgba(255,255,255,0.04)',
                  borderRadius: '8px',
                  padding: '10px 14px',
                  margin: '0 0 20px',
                  fontSize: '12px',
                  color: '#cbd5e1',
                  textAlign: 'left',
                }}
              >
                <div style={{ fontWeight: '600', marginBottom: '4px', color: '#94a3b8' }}>Deletion Summary:</div>
                {deletedCounts.messagesDeleted > 0 && <div>• Messages deleted: {deletedCounts.messagesDeleted}</div>}
                {deletedCounts.conversationsUpdated > 0 && <div>• Conversations updated: {deletedCounts.conversationsUpdated}</div>}
                {deletedCounts.filesDeleted > 0 && <div>• Files removed: {deletedCounts.filesDeleted}</div>}
              </div>
            )}
            <button
              onClick={handleFinish}
              style={{
                padding: '10px 32px',
                borderRadius: '8px',
                border: 'none',
                background: '#6366f1',
                color: '#ffffff',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: '600',
              }}
            >
              Return to Homepage
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
