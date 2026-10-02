import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/context/ToastContext'
import { KeyRound, ArrowLeft, CheckCircle2 } from 'lucide-react'
import apiClient from '@/services/axios'

export default function ForgotPasswordPage() {
  const { showToast } = useToast()
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [devResetUrl, setDevResetUrl] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!email) {
      showToast('Please enter your email address', 'error')
      return
    }
    setLoading(true)
    try {
      const { data } = await apiClient.post('/auth/forgot-password', { email })
      setSubmitted(true)
      if (data.devResetUrl) {
        setDevResetUrl(data.devResetUrl)
      }
      showToast(data.message || 'Password reset instructions sent to your email', 'success')
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to send reset link. Please try again.', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="w-full max-w-md mx-auto">
      <div className="text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--pulse-primary)]/10 text-[var(--pulse-primary)]">
          <KeyRound className="h-7 w-7" />
        </div>
        <h2 className="text-3xl font-bold tracking-tight text-text">Forgot your password?</h2>
        <p className="mt-2 text-sm text-muted">
          No problem. Enter your email and we will send you a reset link.
        </p>
      </div>

      {submitted ? (
        <div className="mt-8 text-center p-6 rounded-2xl border border-border bg-surface shadow-lg">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-green-500/10 text-green-500">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h3 className="text-lg font-semibold text-text">Check your inbox</h3>
          <p className="mt-2 text-xs text-muted">
            We sent a password reset link to <span className="font-medium text-text">{email}</span>
          </p>

          {devResetUrl && (
            <div className="mt-4 p-4 rounded-xl border border-indigo-500/30 bg-indigo-500/10 text-xs text-indigo-200 space-y-2.5 animate-fadeIn text-left">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-indigo-300 flex items-center gap-1.5">
                  🛠️ Local Development Active
                </span>
                <span className="text-[10px] bg-indigo-500/20 px-2 py-0.5 rounded-full border border-indigo-500/30 text-indigo-300 font-mono">
                  Dev Mode
                </span>
              </div>
              <p className="text-indigo-200/85 leading-relaxed">
                SMTP is unconfigured. Use the link below to reset your password instantly:
              </p>
              <div className="flex items-center gap-2 pt-1">
                <a
                  href={devResetUrl}
                  className="flex-1 inline-flex items-center justify-center px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium transition-colors"
                >
                  Reset Password Instantly →
                </a>
                <button
                  type="button"
                  onClick={() => navigator.clipboard.writeText(devResetUrl)}
                  className="px-3 py-2 rounded-lg border border-indigo-500/30 hover:bg-indigo-500/20 text-indigo-200 transition-colors"
                >
                  Copy Link
                </button>
              </div>
            </div>
          )}

          <Button
            variant="outline"
            className="mt-6 w-full"
            onClick={() => { setSubmitted(false); setDevResetUrl('') }}
          >
            Try another email
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          <Input
            label="Email Address"
            type="email"
            placeholder="name@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <Button type="submit" className="w-full h-11 text-base" disabled={loading}>
            {loading ? 'Sending...' : 'Send reset link'}
          </Button>
        </form>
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
