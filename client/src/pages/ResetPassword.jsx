import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/context/ToastContext'
import { Lock, ArrowLeft, CheckCircle2 } from 'lucide-react'
import apiClient from '@/services/axios'

export default function ResetPasswordPage() {
  const navigate = useNavigate()
  const { token } = useParams()
  const { showToast } = useToast()

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!password || !confirmPassword) {
      showToast('Please fill in all fields', 'error')
      return
    }
    if (password.length < 6) {
      showToast('Password must be at least 6 characters', 'error')
      return
    }
    if (password !== confirmPassword) {
      showToast('Passwords do not match', 'error')
      return
    }

    if (!token) {
      showToast('Invalid reset link. Please request a new password reset.', 'error')
      return
    }

    setLoading(true)
    try {
      const { data } = await apiClient.post('/auth/reset-password', { token, password })
      setSuccess(true)
      showToast(data.message || 'Password reset successfully!', 'success')
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to reset password. The link may have expired.', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="w-full max-w-md mx-auto">
      <div className="text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--pulse-primary)]/10 text-[var(--pulse-primary)]">
          <Lock className="h-7 w-7" />
        </div>
        <h2 className="text-3xl font-bold tracking-tight text-text">Set a new password</h2>
        <p className="mt-2 text-sm text-muted">
          Make it something memorable and different from what you used before.
        </p>
      </div>

      {success ? (
        <div className="mt-8 text-center p-6 rounded-2xl border border-border bg-surface shadow-lg">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-green-500/10 text-green-500">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h3 className="text-lg font-semibold text-text">Password reset complete</h3>
          <p className="mt-2 text-xs text-muted">
            Your password has been successfully updated. You can now log in with your new credentials.
          </p>
          <Button
            className="mt-6 w-full h-11"
            onClick={() => navigate('/login')}
          >
            Go to login
          </Button>
        </div>
      ) : (
        <>
          {!token && (
            <div className="mt-6 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200">
              <p className="font-semibold text-amber-300">Invalid Reset Link</p>
              <p className="mt-1 text-amber-200/80">
                This password reset link appears to be invalid. Please request a new one from the forgot password page.
              </p>
              <Link
                to="/forgot-password"
                className="mt-2 inline-flex items-center text-xs font-semibold text-amber-300 underline hover:text-amber-100 transition-colors"
              >
                Request new reset link →
              </Link>
            </div>
          )}
          <form onSubmit={handleSubmit} className="mt-8 space-y-4">
            <Input
              label="New Password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <Input
              label="Confirm New Password"
              type="password"
              placeholder="••••••••"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
            <Button type="submit" className="w-full h-11 text-base" disabled={loading || !token}>
              {loading ? 'Saving...' : 'Set new password'}
            </Button>
          </form>
        </>
      )}

      <div className="mt-6 text-center">
        <Link
          to="/login"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-text transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to log in
        </Link>
      </div>
    </div>
  )
}
