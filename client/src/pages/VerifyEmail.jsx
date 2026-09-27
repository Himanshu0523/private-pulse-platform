import { useState, useEffect } from 'react';
import { useParams, useLocation, useNavigate, Link } from 'react-router-dom';
import { Mail, CheckCircle2, AlertCircle, Loader2, ArrowLeft, RefreshCw } from 'lucide-react';
import apiClient from '@/services/axios';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export default function VerifyEmailPage() {
  const { token } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  // If redirected from registration or login, email and devVerificationUrl might be in location.state
  const initialEmail = location.state?.email || '';
  const initialDevUrl = location.state?.devVerificationUrl || '';
  const [email, setEmail] = useState(initialEmail);
  const [devVerificationUrl, setDevVerificationUrl] = useState(initialDevUrl);

  // Status for token verification mode: 'idle' | 'loading' | 'success' | 'error'
  const [verifyStatus, setVerifyStatus] = useState(token ? 'loading' : 'idle');
  const [verifyMessage, setVerifyMessage] = useState('');

  // Status for resend request: 'idle' | 'loading' | 'success' | 'error'
  const [resendStatus, setResendStatus] = useState('idle');
  const [resendMessage, setResendMessage] = useState('');
  const [countdown, setCountdown] = useState(0);

  // Auto-verify token if present in URL
  useEffect(() => {
    if (!token) return;

    let isMounted = true;

    apiClient
      .get(`/auth/verify-email/${token}`)
      .then((res) => {
        if (isMounted) {
          setVerifyStatus('success');
          setVerifyMessage(res.data?.message || 'Email verified successfully! You can now log in.');
        }
      })
      .catch((err) => {
        if (isMounted) {
          setVerifyStatus('error');
          setVerifyMessage(
            err.response?.data?.message ||
              'Verification link is invalid or has expired. Please request a new verification email.'
          );
        }
      });

    return () => {
      isMounted = false;
    };
  }, [token]);

  // Countdown timer for resend button cooldown
  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  const handleResend = async (e) => {
    if (e) e.preventDefault();
    if (!email || countdown > 0) return;

    setResendStatus('loading');
    setResendMessage('');

    try {
      const res = await apiClient.post(
        '/auth/resend-verification',
        { email },
        { timeout: 15000 } // 15s client timeout to prevent indefinite hang
      );
      setResendStatus('success');
      setResendMessage(
        res.data?.message || 'Verification link sent! Please check your inbox and spam folders.'
      );
      if (res.data?.devVerificationUrl) {
        setDevVerificationUrl(res.data.devVerificationUrl);
      }
      setCountdown(60); // 60s cooldown
    } catch (err) {
      setResendStatus('error');
      const errorMsg =
        err.code === 'ECONNABORTED'
          ? 'Request timed out. Please check your network connection or try again.'
          : err.response?.data?.message ||
            'Failed to resend verification email. Please try again later.';
      setResendMessage(errorMsg);
    }
  };

  return (
    <div className="text-text">
      {/* 1. Token Verification Mode: In Progress */}
      {token && verifyStatus === 'loading' && (
        <div className="text-center py-6">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 border border-primary/20 text-primary mb-5 shadow-lg shadow-primary/10 animate-pulse">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight">Verifying your email</h2>
          <p className="mt-3 text-sm text-muted">
            Please wait while we confirm your email address...
          </p>
        </div>
      )}

      {/* 2. Token Verification Mode: Success */}
      {token && verifyStatus === 'success' && (
        <div className="text-center py-4">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 mb-5 shadow-lg shadow-emerald-500/10">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-white">Email verified!</h2>
          <p className="mt-3 text-sm text-muted max-w-sm mx-auto">
            {verifyMessage || 'Your email address has been verified. Your Pulse account is now active.'}
          </p>

          <div className="mt-8">
            <Button
              onClick={() => navigate('/login')}
              className="w-full py-3"
            >
              Continue to Log In
            </Button>
          </div>
        </div>
      )}

      {/* 3. Token Verification Mode: Error */}
      {token && verifyStatus === 'error' && (
        <div className="py-2">
          <div className="text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 mb-5 shadow-lg shadow-rose-500/10">
              <AlertCircle className="h-9 w-9" />
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-white">Verification Failed</h2>
            <p className="mt-2 text-sm text-rose-300/90 max-w-sm mx-auto">
              {verifyMessage}
            </p>
          </div>

          <div className="mt-8 pt-6 border-t border-white/10">
            <h3 className="text-sm font-semibold text-text mb-2 text-center">
              Request a new verification link
            </h3>
            <form onSubmit={handleResend} className="space-y-4 mt-4">
              <Input
                label="Your Email Address"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
              />

              {resendMessage && (
                <div
                  className={`p-3 rounded-lg text-xs font-medium border ${
                    resendStatus === 'success'
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                      : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                  }`}
                >
                  {resendMessage}
                </div>
              )}

              <Button
                type="submit"
                disabled={resendStatus === 'loading' || countdown > 0 || !email}
                className="w-full"
              >
                {resendStatus === 'loading' ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Sending...
                  </>
                ) : countdown > 0 ? (
                  `Resend available in ${countdown}s`
                ) : (
                  <>
                    <RefreshCw className="mr-2 h-4 w-4" />
                    Resend Verification Email
                  </>
                )}
              </Button>
            </form>

            {devVerificationUrl && (
              <div className="mt-4 p-4 rounded-xl border border-indigo-500/30 bg-indigo-500/10 text-xs text-indigo-200 space-y-2.5 animate-fadeIn">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-indigo-300 flex items-center gap-1.5">
                    🛠️ Local Development Active
                  </span>
                  <span className="text-[10px] bg-indigo-500/20 px-2 py-0.5 rounded-full border border-indigo-500/30 text-indigo-300 font-mono">
                    Dev Mode
                  </span>
                </div>
                <p className="text-indigo-200/85 leading-relaxed">
                  Real SMTP is unconfigured in <code>.env</code>. You can verify this account immediately:
                </p>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      const path = devVerificationUrl.replace(/^https?:\/\/[^/]+/, '');
                      navigate(path);
                    }}
                    className="flex-1 inline-flex items-center justify-center px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium transition-colors"
                  >
                    Verify Account Instantly →
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(devVerificationUrl);
                    }}
                    className="px-3 py-2 rounded-lg border border-indigo-500/30 hover:bg-indigo-500/20 text-indigo-200 transition-colors"
                  >
                    Copy Link
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="mt-6 text-center">
            <Link
              to="/login"
              className="inline-flex items-center text-sm font-medium text-muted hover:text-white transition-colors"
            >
              <ArrowLeft className="mr-1.5 h-4 w-4" />
              Back to Sign In
            </Link>
          </div>
        </div>
      )}

      {/* 4. Awaiting Verification / Resend Mode (No token in URL) */}
      {!token && (
        <div>
          <div className="text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 mb-5 shadow-lg shadow-indigo-500/10">
              <Mail className="h-8 w-8" />
            </div>
            <h2 className="text-3xl font-bold tracking-tight text-white">Check your email</h2>
            <p className="mt-3 text-sm text-muted max-w-sm mx-auto">
              We have sent a verification link to{' '}
              {email ? <span className="font-semibold text-text">{email}</span> : 'your email address'}.
              Click the link in the message to activate your account.
            </p>
          </div>

          <form onSubmit={handleResend} className="mt-8 space-y-4">
            <Input
              label="Email Address"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
            />

            {resendMessage && (
              <div
                className={`p-3 rounded-lg text-xs font-medium border ${
                  resendStatus === 'success'
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                }`}
              >
                {resendMessage}
              </div>
            )}

            <Button
              type="submit"
              disabled={resendStatus === 'loading' || countdown > 0 || !email}
              className="w-full"
            >
              {resendStatus === 'loading' ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Sending link...
                </>
              ) : countdown > 0 ? (
                `Resend available in ${countdown}s`
              ) : (
                <>
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Resend Verification Email
                </>
              )}
            </Button>
          </form>

          {devVerificationUrl && (
            <div className="mt-6 p-4 rounded-xl border border-indigo-500/30 bg-indigo-500/10 text-xs text-indigo-200 space-y-2.5 animate-fadeIn">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-indigo-300 flex items-center gap-1.5">
                  🛠️ Local Development Active
                </span>
                <span className="text-[10px] bg-indigo-500/20 px-2 py-0.5 rounded-full border border-indigo-500/30 text-indigo-300 font-mono">
                  Dev Mode
                </span>
              </div>
              <p className="text-indigo-200/85 leading-relaxed">
                SMTP is unconfigured in <code>.env</code>. You can verify this account immediately using the dev shortcut below:
              </p>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    const path = devVerificationUrl.replace(/^https?:\/\/[^/]+/, '');
                    navigate(path);
                  }}
                  className="flex-1 inline-flex items-center justify-center px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium transition-colors"
                >
                  Verify Account Instantly →
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(devVerificationUrl);
                  }}
                  className="px-3 py-2 rounded-lg border border-indigo-500/30 hover:bg-indigo-500/20 text-indigo-200 transition-colors"
                >
                  Copy Link
                </button>
              </div>
            </div>
          )}

          <p className="mt-6 text-center text-xs text-muted">
            Didn't receive an email? Check your spam/junk folder or verify that you entered the right address.
          </p>
          <p className="mt-2 text-center text-[11px] text-muted/70">
            💡 Local tip: If running locally without SMTP, verification links are also printed directly to your server terminal.
          </p>

          <div className="mt-8 text-center border-t border-white/10 pt-6">
            <Link
              to="/login"
              className="inline-flex items-center text-sm font-medium text-muted hover:text-white transition-colors"
            >
              <ArrowLeft className="mr-1.5 h-4 w-4" />
              Back to Sign In
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
