import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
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
import {
  ShieldCheck,
  ShieldAlert,
  KeyRound,
  RefreshCw,
  Lock,
  X,
  Trash2,
  Download,
  Sliders,
  Shield,
  FileText,
  Blocks,
  Sun,
  Moon,
  Bell,
  Eye
} from 'lucide-react'

export default function SettingsForm() {
  const user = useAuthStore((s) => s.user)
  const setUser = useAuthStore((s) => s.setUser)
  const [activeTab, setActiveTab] = useState('general') // 'general' | 'security' | 'privacy'

  const { data: settings } = useSettings()
  const { register, handleSubmit, reset } = useForm({
    defaultValues: {
      emailNotifications: user?.settings?.notifications?.email ?? true,
      pushNotifications: user?.settings?.notifications?.push ?? true,
      profileVisibility: user?.settings?.privacy?.profileVisibility ?? 'public',
      theme: user?.settings?.theme ?? 'light',
    }
  })
  const updateMutation = useUpdateSettings()
  const { toggleTheme } = useTheme()

  const [isSetupOpen, setIsSetupOpen] = useState(false)
  const [passwordPromptAction, setPasswordPromptAction] = useState(null)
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

  return (
    <div className="space-y-4 sm:space-y-6 w-full">
      {/* Responsive Settings Navigation Tabs */}
      <div className="flex items-center gap-1 p-1.5 bg-[var(--pulse-surface)] border border-[var(--pulse-border-subtle)] rounded-2xl overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => setActiveTab('general')}
          className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all flex-1 justify-center whitespace-nowrap min-w-0 cursor-pointer ${
            activeTab === 'general'
              ? 'bg-[var(--pulse-primary)] text-white shadow-md shadow-[var(--pulse-primary)]/20'
              : 'text-[var(--pulse-text-secondary)] hover:text-[var(--pulse-text)] hover:bg-[var(--pulse-surface-hover)]'
          }`}
        >
          <Sliders className="w-4 h-4 shrink-0" />
          <span className="hidden xs:inline sm:inline">General & Appearance</span>
          <span className="xs:hidden sm:hidden">General</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('security')}
          className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all flex-1 justify-center whitespace-nowrap min-w-0 cursor-pointer ${
            activeTab === 'security'
              ? 'bg-[var(--pulse-primary)] text-white shadow-md shadow-[var(--pulse-primary)]/20'
              : 'text-[var(--pulse-text-secondary)] hover:text-[var(--pulse-text)] hover:bg-[var(--pulse-surface-hover)]'
          }`}
        >
          <Shield className="w-4 h-4 shrink-0" />
          <span className="hidden xs:inline sm:inline">Security & 2FA</span>
          <span className="xs:hidden sm:hidden">Security</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('privacy')}
          className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all flex-1 justify-center whitespace-nowrap min-w-0 cursor-pointer ${
            activeTab === 'privacy'
              ? 'bg-[var(--pulse-primary)] text-white shadow-md shadow-[var(--pulse-primary)]/20'
              : 'text-[var(--pulse-text-secondary)] hover:text-[var(--pulse-text)] hover:bg-[var(--pulse-surface-hover)]'
          }`}
        >
          <FileText className="w-4 h-4 shrink-0" />
          <span className="hidden xs:inline sm:inline">Privacy & Data</span>
          <span className="xs:hidden sm:hidden">Privacy</span>
        </button>
      </div>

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

      {/* TAB 1: General & Appearance */}
      {activeTab === 'general' && (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 animate-in fade-in duration-150">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="p-4 sm:p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2.5 mb-3">
                  <div className="p-2 rounded-xl bg-primary/10 text-primary shrink-0">
                    <Sun className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-text">Appearance & Theme</h3>
                    <p className="text-xs text-muted">Choose light or dark — whatever feels right</p>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-3 border-t border-border/40">
                <select
                  {...register('theme')}
                  className="w-full sm:w-auto border rounded-xl px-3.5 py-2 text-xs bg-background text-text border-border/80 focus:outline-none focus:ring-2 focus:ring-primary/40"
                >
                  <option value="light">Light Theme</option>
                  <option value="dark">Dark Theme</option>
                </select>

                <Button type="button" variant="outline" size="sm" onClick={toggleTheme} className="w-full sm:w-auto justify-center">
                  <Moon className="w-3.5 h-3.5 mr-1.5" /> Toggle Theme
                </Button>
              </div>
            </Card>

            <Card className="p-4 sm:p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2.5 mb-3">
                  <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500 shrink-0">
                    <Eye className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-text">Profile Privacy</h3>
                    <p className="text-xs text-muted">Choose who can see your profile</p>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-border/40">
                <select
                  {...register('profileVisibility')}
                  className="w-full border rounded-xl px-3.5 py-2 text-xs bg-background text-text border-border/80 focus:outline-none focus:ring-2 focus:ring-primary/40"
                >
                  <option value="public">Public (Everyone in workspace)</option>
                  <option value="friends">Friends only</option>
                  <option value="private">Private (Only you)</option>
                </select>
              </div>
            </Card>
          </div>

          <Card className="p-4 sm:p-5">
            <div className="flex items-center gap-2.5 mb-3">
              <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-500 shrink-0">
                <Bell className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-text">Notification Preferences</h3>
                <p className="text-xs text-muted">Choose how you want to hear about new messages and activity</p>
              </div>
            </div>

            <div className="space-y-2.5 pt-1">
              <label className="flex items-center gap-2.5 text-xs text-text cursor-pointer">
                <input
                  type="checkbox"
                  {...register('emailNotifications')}
                  className="rounded border-border text-primary focus:ring-primary/40"
                />
                <span>Send me email digests for mentions and important updates</span>
              </label>

              <label className="flex items-center gap-2.5 text-xs text-text cursor-pointer">
                <input
                  type="checkbox"
                  {...register('pushNotifications')}
                  className="rounded border-border text-primary focus:ring-primary/40"
                />
                <span>Show browser notifications for new messages</span>
              </label>
            </div>
          </Card>

          <Button type="submit" className="w-full py-2.5 text-xs font-semibold" disabled={updateMutation.isPending}>
            {updateMutation.isPending ? 'Saving settings...' : 'Save Settings'}
          </Button>
        </form>
      )}

      {/* TAB 2: Security & Passkeys */}
      {activeTab === 'security' && (
        <div className="space-y-4 animate-in fade-in duration-150">
          {/* Two-Factor Authentication Security Card */}
          <Card className="p-4 sm:p-5">
            <div className="flex items-start sm:items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className={`p-2 rounded-xl border shrink-0 ${twoFactorActive ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' : 'bg-amber-500/10 text-amber-500 border-amber-500/20'}`}>
                  {twoFactorActive ? <ShieldCheck className="w-5 h-5" /> : <ShieldAlert className="w-5 h-5" />}
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-text truncate">Two-step login (2FA)</h3>
                  <p className="text-xs text-muted truncate">
                    {twoFactorActive ? 'Your account has an extra layer of protection' : 'Add an extra step when you log in'}
                  </p>
                </div>
              </div>
              <span className={`text-[11px] px-2.5 py-0.5 rounded-full font-medium shrink-0 border ${twoFactorActive ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30' : 'bg-slate-200 dark:bg-slate-800 text-muted border-border/80'}`}>
                {twoFactorActive ? 'Enabled' : 'Disabled'}
              </span>
            </div>

            <p className="text-xs text-muted leading-relaxed mb-4">
              {twoFactorActive
                ? 'Each time you sign in, you will enter a code from your authenticator app (Google Authenticator, Authy, or similar).'
                : 'When enabled, you will need both your password and a code from an authenticator app to sign in. Highly recommended.'}
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-2.5 pt-1">
              {!twoFactorActive ? (
                <Button
                  type="button"
                  onClick={() => setIsSetupOpen(true)}
                  className="flex items-center justify-center gap-1.5 text-xs py-2 w-full sm:w-auto"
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
                    className="flex items-center justify-center gap-1.5 text-xs py-2 w-full sm:w-auto"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Regenerate Codes
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setPasswordPromptAction('disable')}
                    className="text-xs py-2 text-rose-500 hover:text-rose-600 hover:bg-rose-500/10 w-full sm:w-auto justify-center"
                  >
                    Disable 2FA
                  </Button>
                </>
              )}
            </div>
          </Card>

          {/* WebAuthn / Passkeys Security Card */}
          <Card className="p-4 sm:p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-500 border border-indigo-500/20 shrink-0">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-text">Passkeys</h3>
                  <p className="text-xs text-muted">Sign in with Touch ID, Face ID, or your device PIN</p>
                </div>
              </div>
            </div>

            <p className="text-xs text-muted leading-relaxed mb-4">
              Passkeys let you skip the password entirely. Your device verifies you with a fingerprint, face, or PIN — fast and secure.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-2.5">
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
                className="flex items-center justify-center gap-1.5 text-xs py-2 w-full sm:w-auto"
              >
                <KeyRound className="w-3.5 h-3.5 text-indigo-500" />
                {actionLoading ? 'Registering...' : 'Register Passkey'}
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
                className="text-xs py-2 text-amber-500 hover:text-amber-600 hover:bg-amber-500/10 w-full sm:w-auto justify-center"
              >
                Sign Out Everywhere
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* TAB 3: Privacy, Data & Danger Zone */}
      {activeTab === 'privacy' && (
        <div className="space-y-4 animate-in fade-in duration-150">
          <Card className="p-4 sm:p-5">
            <h3 className="text-sm font-semibold text-text mb-1 flex items-center gap-2">
              <Download size={16} className="text-primary" />
              Download your data
            </h3>
            <p className="text-xs text-muted mb-4">
              Get a copy of everything — your messages, files, and call history, packed into a single download.
            </p>
            <DataExportButton />
          </Card>

          <Card className="p-4 sm:p-5">
            <h3 className="text-sm font-semibold text-text mb-1 flex items-center gap-2">
              <Blocks size={16} className="text-indigo-400" />
              Connected apps
            </h3>
            <p className="text-xs text-muted mb-4">
              Link Pulse to your other tools — GitHub, Jira, Slack webhooks, and more.
            </p>
            <Link to="/integrations" className="inline-block w-full sm:w-auto">
              <Button variant="outline" size="sm" className="text-xs w-full sm:w-auto justify-center">
                Browse integrations →
              </Button>
            </Link>
          </Card>

          {/* Danger Zone Card */}
          <Card className="p-4 sm:p-5 border-rose-500/25 bg-rose-500/5">
            <h4 className="text-sm font-semibold mb-1.5 flex items-center gap-1.5 text-rose-500">
              <Trash2 size={16} />
              Delete account
            </h4>
            <p className="text-xs text-muted mb-4">
              Permanently removes your account, messages, and all uploaded files. This cannot be undone.
            </p>
            <button
              type="button"
              onClick={() => setShowDeleteModal(true)}
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 text-xs font-semibold transition-colors text-center"
            >
              Delete My Account
            </button>
          </Card>
        </div>
      )}

      <DeleteAccountModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
      />
    </div>
  )
}