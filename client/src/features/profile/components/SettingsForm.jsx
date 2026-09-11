import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { useSettings } from '../hooks/useSettings'
import { useUpdateSettings } from '../hooks/useUpdateSettings'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { useTheme } from '@/context/ThemeContext'
import { useAuthStore } from '@/store/authStore'
import apiClient from '@/services/axios'
import toast from 'react-hot-toast'
import TwoFactorSetupModal from './TwoFactorSetupModal'
import DeleteAccountModal from './DeleteAccountModal'
import DataExportButton from './DataExportButton'
import IntegrationOverview from '../../integrations/components/IntegrationOverview'
import { ShieldCheck, ShieldAlert, KeyRound, RefreshCw, Lock, X, Trash2, Download } from 'lucide-react'

export default function SettingsForm() {
  const user = useAuthStore((s) => s.user)
  const setUser = useAuthStore((s) => s.setUser)

  const { data: settings, isLoading } = useSettings()
  const { register, handleSubmit, reset } = useForm()
  const updateMutation = useUpdateSettings()
  const { toggleTheme } = useTheme()

  const [isSetupOpen, setIsSetupOpen] = useState(false)
  const [passwordPromptAction, setPasswordPromptAction] = useState(null) // 'disable' | 'regenerate' | null
  const [confirmPassword, setConfirmPassword] = useState('')
  const [actionLoading, setActionLoading] = useState(false)
  const [newBackupCodes, setNewBackupCodes] = useState([])
  const [showDeleteModal, setShowDeleteModal] = useState(false)

  const twoFactorActive = user?.twoFactorEnabled || false

  useEffect(() => {
    if (settings) {
      reset({
        emailNotifications: settings.notifications?.email ?? true,
        pushNotifications: settings.notifications?.push ?? true,
        profileVisibility: settings.privacy?.profileVisibility ?? 'public',
        theme: settings.theme ?? 'light',
      })
    }
  }, [settings, reset])

  const onSubmit = (data) => {
    updateMutation.mutate({
      notifications: { email: data.emailNotifications, push: data.pushNotifications },
      privacy: { profileVisibility: data.profileVisibility },
      theme: data.theme,
    })
  }

  const handlePasswordConfirmAction = async (e) => {
    e?.preventDefault()
    if (!confirmPassword) {
      toast.error('Password is required')
      return
    }

    setActionLoading(true)
    try {
      if (passwordPromptAction === 'disable') {
        const res = await apiClient.post('/auth/2fa/disable', { password: confirmPassword })
        setUser({ ...user, twoFactorEnabled: false })
        toast.success(res.data.message || '2FA has been disabled')
        setPasswordPromptAction(null)
        setConfirmPassword('')
      } else if (passwordPromptAction === 'regenerate') {
        const res = await apiClient.post('/auth/2fa/backup', { password: confirmPassword })
        setNewBackupCodes(res.data.backupCodes || [])
        toast.success('New backup codes generated')
        setPasswordPromptAction(null)
        setConfirmPassword('')
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Operation failed')
    } finally {
      setActionLoading(false)
    }
  }

  if (isLoading) return <p>Loading settings...</p>

  return (
    <div className="space-y-6 max-w-lg mx-auto">
      {/* 2FA Setup Wizard Modal */}
      <TwoFactorSetupModal
        isOpen={isSetupOpen}
        onClose={() => setIsSetupOpen(false)}
        onSetupSuccess={() => {
          setUser({ ...user, twoFactorEnabled: true })
        }}
      />

      {/* Password Confirmation Modal for Disable / Regenerate */}
      {passwordPromptAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-surface border border-border/80 rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-rose-500/10 text-rose-500 border border-rose-500/20">
                  <Lock className="w-5 h-5" />
                </div>
                <h4 className="font-semibold text-text text-base">
                  {passwordPromptAction === 'disable' ? 'Disable 2FA' : 'Regenerate Backup Codes'}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPasswordPromptAction(null)
                  setConfirmPassword('')
                }}
                className="text-muted hover:text-text"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-muted">
              {passwordPromptAction === 'disable'
                ? 'Please enter your current password to confirm disabling two-factor authentication.'
                : 'Please enter your password to regenerate your 10 single-use recovery codes. Old codes will be invalidated immediately.'}
            </p>

            <form onSubmit={handlePasswordConfirmAction} className="space-y-4">
              <input
                type="password"
                placeholder="Enter current password"
                autoComplete="current-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoFocus
                className="w-full bg-background border border-border/80 rounded-xl px-3.5 py-2.5 text-sm text-text placeholder-muted focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary"
              />
              <div className="flex justify-end gap-2 pt-1">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setPasswordPromptAction(null)
                    setConfirmPassword('')
                  }}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant={passwordPromptAction === 'disable' ? 'danger' : 'default'}
                  disabled={actionLoading || !confirmPassword}
                >
                  {actionLoading ? 'Verifying...' : 'Confirm'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Newly Regenerated Backup Codes Dialog */}
      {newBackupCodes.length > 0 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-surface border border-border/80 rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <h4 className="font-semibold text-text text-base flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-primary" />
              New Backup Recovery Codes
            </h4>
            <p className="text-xs text-muted">
              Save these codes safely. Old backup recovery codes are now deactivated.
            </p>
            <div className="grid grid-cols-2 gap-2 p-3 bg-surface2/60 rounded-xl border border-border/60">
              {newBackupCodes.map((c, i) => (
                <div key={i} className="font-mono text-xs text-center p-1.5 bg-background rounded-lg text-text">
                  {c}
                </div>
              ))}
            </div>
            <Button
              type="button"
              className="w-full"
              onClick={() => {
                navigator.clipboard.writeText(newBackupCodes.join('\n'))
                toast.success('Codes copied to clipboard')
                setNewBackupCodes([])
              }}
            >
              Copy Codes & Close
            </Button>
          </div>
        </div>
      )}

      {/* Two-Factor Authentication Security Card */}
      <Card>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2.5">
            <div className={`p-2 rounded-xl border ${twoFactorActive ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' : 'bg-amber-500/10 text-amber-500 border-amber-500/20'}`}>
              {twoFactorActive ? <ShieldCheck className="w-5 h-5" /> : <ShieldAlert className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="font-semibold text-text">Two-Factor Authentication (2FA)</h3>
              <p className="text-xs text-muted">
                {twoFactorActive ? 'Active and protecting your account' : 'Strongly recommended for account protection'}
              </p>
            </div>
          </div>
          <span className={`text-xs px-2.5 py-1 rounded-full font-medium border ${twoFactorActive ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30' : 'bg-slate-200 dark:bg-slate-800 text-muted border-border/80'}`}>
            {twoFactorActive ? 'Enabled' : 'Disabled'}
          </span>
        </div>

        <p className="text-xs text-muted leading-relaxed mb-4">
          {twoFactorActive
            ? 'When you log in, you will be prompted for a 6-digit TOTP code generated by your authenticator app.'
            : 'Secure your login by requiring a verification code from Google Authenticator, Authy, or 1Password in addition to your password.'}
        </p>

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          {!twoFactorActive ? (
            <Button
              type="button"
              onClick={() => setIsSetupOpen(true)}
              className="flex items-center gap-1.5 text-xs py-2"
            >
              <ShieldCheck className="w-4 h-4" />
              Set Up 2FA
            </Button>
          ) : (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={() => setPasswordPromptAction('regenerate')}
                className="flex items-center gap-1.5 text-xs py-2"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Regenerate Backup Codes
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setPasswordPromptAction('disable')}
                className="text-xs py-2 text-rose-500 hover:text-rose-600 hover:bg-rose-500/10"
              >
                Disable 2FA
              </Button>
            </>
          )}
        </div>
      </Card>

      {/* WebAuthn / Passkeys Security Card */}
      <Card>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-500 border border-indigo-500/20">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-text">Passkeys & Passwordless (WebAuthn)</h3>
              <p className="text-xs text-muted">Log in securely using Touch ID, Face ID, or Windows Hello</p>
            </div>
          </div>
        </div>
        <p className="text-xs text-muted leading-relaxed mb-4">
          Passkeys allow you to sign in with biometric authentication on your device without needing a password.
        </p>
        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            disabled={actionLoading}
            onClick={async () => {
              setActionLoading(true);
              try {
                const { startRegistration, browserSupportsWebAuthn } = await import('@simplewebauthn/browser');
                if (!browserSupportsWebAuthn()) {
                  toast.error('Passkeys (WebAuthn) are not supported on this browser or platform.');
                  return;
                }
                const res = await apiClient.post('/auth/passkeys/register-options');
                if (!res.data?.options) {
                  throw new Error(res.data?.message || 'Failed to retrieve passkey options');
                }
                const attResp = await startRegistration({ optionsJSON: res.data.options });
                await apiClient.post('/auth/passkeys/register-verify', { attestationResponse: attResp });
                toast.success('Passkey registered successfully! 🔑');
              } catch (err) {
                if (err.name === 'NotAllowedError') {
                  toast.error('Passkey registration cancelled.');
                } else {
                  toast.error(err.response?.data?.message || err.message || 'Passkey registration failed');
                }
              } finally {
                setActionLoading(false);
              }
            }}
            className="flex items-center gap-1.5 text-xs py-2"
          >
            <KeyRound className="w-4 h-4 text-indigo-500" />
            {actionLoading ? 'Registering Passkey...' : 'Register Device Passkey'}
          </Button>

          <Button
            type="button"
            variant="ghost"
            onClick={async () => {
              if (window.confirm('Are you sure you want to sign out of all active devices and sessions?')) {
                try {
                  await apiClient.post('/auth/signout-everywhere');
                  toast.success('Signed out of all sessions.');
                  window.location.href = '/login';
                } catch (err) {
                  toast.error(err.response?.data?.message || 'Failed to sign out everywhere.');
                }
              }
            }}
            className="text-xs py-2 text-amber-500 hover:text-amber-600 hover:bg-amber-500/10"
          >
            Sign Out Everywhere
          </Button>
        </div>
      </Card>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <Card>
          <h3 className="font-semibold mb-3">Notifications</h3>
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm text-text">
              <input type="checkbox" {...register('emailNotifications')} />
              <span>Email notifications</span>
            </label>
            <label className="flex items-center gap-2 text-sm text-text">
              <input type="checkbox" {...register('pushNotifications')} />
              <span>Push notifications (in-app)</span>
            </label>
          </div>
        </Card>
        <Card>
          <h3 className="font-semibold mb-3">Privacy</h3>
          <select {...register('profileVisibility')} className="border rounded-xl px-3 py-2 text-sm bg-background text-text border-border/80">
            <option value="public">Public</option>
            <option value="friends">Friends only</option>
            <option value="private">Private</option>
          </select>
        </Card>
        <Card>
          <h3 className="font-semibold mb-3">Theme</h3>
          <div className="flex gap-4 items-center">
            <select {...register('theme')} className="border rounded-xl px-3 py-2 text-sm bg-background text-text border-border/80">
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
            <Button type="button" variant="outline" onClick={toggleTheme}>
              Toggle now (local)
            </Button>
          </div>
          <p className="text-xs text-muted mt-1">Syncs with backend on save.</p>
        </Card>
        <Button type="submit" className="w-full" disabled={updateMutation.isPending}>
          {updateMutation.isPending ? 'Saving...' : 'Save Settings'}
        </Button>
      </form>

      {/* Privacy & Data — GDPR Section */}
      {/* Workspace Integrations Platform Card */}
      <Card className="p-5 mt-6">
        <IntegrationOverview workspaceId={user?.workspaceId || user?.currentWorkspace || user?._id} />
      </Card>

      <Card className="p-5 mt-6" style={{ border: '1px solid rgba(239,68,68,0.15)' }}>
        <h3 className="text-sm font-semibold text-foreground mb-1 flex items-center gap-2">
          <Download size={16} />
          Privacy & Data
        </h3>
        <p className="text-xs text-muted mb-4">
          Manage your personal data in compliance with GDPR.
        </p>

        <div className="space-y-3">
          {/* Data Export */}
          <div>
            <p className="text-xs text-muted mb-2">
              Download a copy of all your data (messages, files, call history) as a ZIP archive.
            </p>
            <DataExportButton />
          </div>

          {/* Danger Zone */}
          <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '16px', marginTop: '16px' }}>
            <h4 className="text-xs font-semibold mb-2 flex items-center gap-1.5" style={{ color: '#ef4444' }}>
              <Trash2 size={14} />
              Danger Zone
            </h4>
            <p className="text-xs text-muted mb-3">
              Permanently delete your account and all associated data. This action cannot be undone.
            </p>
            <button
              type="button"
              onClick={() => setShowDeleteModal(true)}
              style={{
                padding: '8px 20px',
                borderRadius: '8px',
                border: '1px solid rgba(239,68,68,0.4)',
                background: 'rgba(239,68,68,0.1)',
                color: '#f87171',
                cursor: 'pointer',
                fontSize: '13px',
                fontWeight: '500',
                transition: 'all 0.2s ease',
              }}
            >
              Delete My Account
            </button>
          </div>
        </div>
      </Card>

      <DeleteAccountModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
      />
    </div>
  )
}