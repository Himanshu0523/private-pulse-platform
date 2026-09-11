import { useState, useEffect } from 'react';
import apiClient from '@/services/axios';
import { Button } from '@/components/ui/Button';
import toast from 'react-hot-toast';
import { ShieldCheck, Copy, Download, Check, X, AlertTriangle } from 'lucide-react';

export default function TwoFactorSetupModal({ isOpen, onClose, onSetupSuccess }) {
  const [step, setStep] = useState(1); // 1: QR, 2: Verify, 3: Backup Codes
  const [verifying, setVerifying] = useState(false);
  const [setupData, setSetupData] = useState(null);
  const [verifyCode, setVerifyCode] = useState('');
  const [backupCodes, setBackupCodes] = useState([]);
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedCodes, setCopiedCodes] = useState(false);

  const handleClose = () => {
    setStep(1);
    setVerifyCode('');
    setBackupCodes([]);
    setCopiedKey(false);
    setCopiedCodes(false);
    setSetupData(null);
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;

    apiClient
      .post('/auth/2fa/setup')
      .then((res) => {
        if (isMounted) {
          setSetupData(res.data);
        }
      })
      .catch((err) => {
        if (isMounted) {
          const msg = err.response?.data?.message || 'Failed to initiate 2FA setup';
          if (err.response?.status === 400 && msg.includes('already enabled')) {
            onSetupSuccess?.();
          }
          toast.error(msg);
          onClose();
        }
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, onClose]);

  const handleCopyKey = () => {
    if (setupData?.secret) {
      navigator.clipboard.writeText(setupData.secret);
      setCopiedKey(true);
      toast.success('Secret key copied to clipboard');
      setTimeout(() => setCopiedKey(false), 2500);
    }
  };

  const handleVerify = async (e) => {
    e?.preventDefault();
    if (!verifyCode || verifyCode.trim().length < 6) {
      toast.error('Please enter a valid 6-digit code');
      return;
    }

    setVerifying(true);
    try {
      const res = await apiClient.post('/auth/2fa/verify-setup', {
        token: verifyCode.trim(),
      });
      setBackupCodes(res.data.backupCodes || []);
      setStep(3);
      toast.success('2FA verified successfully!');
      if (onSetupSuccess) onSetupSuccess();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid verification code');
    } finally {
      setVerifying(false);
    }
  };

  const handleCopyAllCodes = () => {
    if (backupCodes.length) {
      navigator.clipboard.writeText(backupCodes.join('\n'));
      setCopiedCodes(true);
      toast.success('Backup recovery codes copied');
      setTimeout(() => setCopiedCodes(false), 2500);
    }
  };

  const handleDownloadCodes = () => {
    const content = `PULSE CHAT - 2FA BACKUP RECOVERY CODES\nGenerated: ${new Date().toISOString()}\n\nEach code can be used ONCE to sign in if you lose access to your authenticator app:\n\n${backupCodes.join('\n')}\n\nKeep these codes in a safe, offline place.`;
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'pulse-2fa-backup-codes.txt';
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Backup codes downloaded');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        className="bg-surface border border-border/80 rounded-2xl shadow-2xl backdrop-blur-xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border/80 bg-surface2/40">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-primary/15 text-primary border border-primary/20">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-text text-base">Enable Two-Factor Authentication</h3>
              <p className="text-xs text-muted">Protect your account with an extra security layer</p>
            </div>
          </div>
          <button 
            onClick={handleClose}
            className="p-1.5 rounded-lg text-muted hover:text-text hover:bg-surface2 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Steps Breadcrumbs */}
        <div className="flex items-center justify-between px-8 py-3 border-b border-border/60 bg-surface2/20 text-xs font-medium">
          <span className={step === 1 ? 'text-primary font-semibold' : 'text-muted'}>
            1. Scan QR
          </span>
          <span className="text-border">→</span>
          <span className={step === 2 ? 'text-primary font-semibold' : 'text-muted'}>
            2. Verify Code
          </span>
          <span className="text-border">→</span>
          <span className={step === 3 ? 'text-primary font-semibold' : 'text-muted'}>
            3. Backup Codes
          </span>
        </div>

        {/* Body */}
        <div className="p-6">
          {!setupData && (
            <div className="py-12 text-center text-sm text-muted">
              Generating secure 2FA keys...
            </div>
          )}

          {/* STEP 1: QR Code & Secret */}
          {step === 1 && setupData && (
            <div className="space-y-5">
              <p className="text-sm text-muted leading-relaxed">
                Scan this QR code using an authenticator app such as <strong>Google Authenticator</strong>, <strong>Authy</strong>, or <strong>1Password</strong>.
              </p>

              <div className="flex flex-col items-center justify-center p-4 bg-white rounded-xl shadow-inner border border-border/60 w-fit mx-auto">
                <img 
                  src={setupData.qrCode} 
                  alt="2FA QR Code" 
                  className="w-48 h-48 object-contain"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted uppercase tracking-wider">
                  Can't scan? Enter this key manually:
                </label>
                <div className="flex items-center gap-2">
                  <div className="flex-1 font-mono text-xs p-2.5 bg-surface2 rounded-xl border border-border/80 text-text tracking-widest break-all select-all">
                    {setupData.secret}
                  </div>
                  <Button 
                    type="button" 
                    variant="outline" 
                    size="sm" 
                    onClick={handleCopyKey}
                    className="shrink-0 flex items-center gap-1.5 text-xs py-2"
                  >
                    {copiedKey ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedKey ? 'Copied' : 'Copy'}
                  </Button>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <Button type="button" variant="ghost" onClick={handleClose}>
                  Cancel
                </Button>
                <Button type="button" onClick={() => setStep(2)}>
                  Next Step
                </Button>
              </div>
            </div>
          )}

          {/* STEP 2: Verify TOTP Code */}
          {step === 2 && (
            <form onSubmit={handleVerify} className="space-y-5">
              <p className="text-sm text-muted">
                Enter the 6-digit code currently shown in your authenticator app to confirm setup:
              </p>

              <div>
                <label className="block text-xs font-medium text-text uppercase tracking-wider mb-2">
                  6-Digit Authenticator Code
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={verifyCode}
                  onChange={(e) => setVerifyCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="123456"
                  autoFocus
                  className="w-full text-center tracking-[0.4em] font-mono text-2xl py-3 bg-background border border-border/80 rounded-xl text-text placeholder-muted focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary"
                />
              </div>

              <div className="flex justify-between items-center pt-2">
                <Button type="button" variant="ghost" onClick={() => setStep(1)}>
                  Back
                </Button>
                <Button type="submit" disabled={verifying || verifyCode.length !== 6}>
                  {verifying ? 'Verifying...' : 'Verify & Activate'}
                </Button>
              </div>
            </form>
          )}

          {/* STEP 3: Backup Recovery Codes */}
          {step === 3 && (
            <div className="space-y-5">
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-start gap-3 text-amber-600 dark:text-amber-400">
                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                <p className="text-xs leading-relaxed">
                  <strong>Save these backup recovery codes immediately!</strong> If you lose access to your phone or authenticator app, these codes are the <em>only</em> way to access your account.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 p-4 bg-surface2/50 rounded-xl border border-border/80">
                {backupCodes.map((code, idx) => (
                  <div key={idx} className="font-mono text-xs text-text tracking-widest bg-background/60 p-2 rounded-lg text-center border border-border/40">
                    {code}
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <Button 
                  type="button" 
                  variant="outline" 
                  size="sm" 
                  onClick={handleCopyAllCodes}
                  className="flex-1 flex items-center justify-center gap-1.5 text-xs py-2"
                >
                  {copiedCodes ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedCodes ? 'Copied' : 'Copy All Codes'}
                </Button>
                <Button 
                  type="button" 
                  variant="outline" 
                  size="sm" 
                  onClick={handleDownloadCodes}
                  className="flex-1 flex items-center justify-center gap-1.5 text-xs py-2"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download .txt
                </Button>
              </div>

              <div className="pt-2">
                <Button 
                  type="button" 
                  className="w-full" 
                  onClick={handleClose}
                >
                  I've Safely Stored My Codes
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
