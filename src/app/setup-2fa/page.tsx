'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import QRCode from 'qrcode';
import { AlertCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { adminService } from '@/services/admin.service';
import { useT } from '@/i18n/I18nProvider';

// TOTP enrolment. The backend refuses every admin route (403 TOTP_REQUIRED)
// until the staff member has enabled TOTP; the axios interceptor sends them here.
export default function SetupTotpPage() {
  const router = useRouter();
  const t = useT();
  const [qr, setQr] = useState<string | null>(null);
  const [secret, setSecret] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await adminService.setupTotp();
        const uri: string | undefined = res?.data?.uri;
        if (!uri || !uri.startsWith('otpauth://')) throw new Error('no uri');
        const dataUrl = await QRCode.toDataURL(uri, { margin: 1, width: 220 });
        if (!cancelled) {
          setQr(dataUrl);
          setSecret(res?.data?.secret || '');
        }
      } catch (err: any) {
        if (err?.response?.status === 401) {
          router.replace('/login');
          return;
        }
        // Already enabled: nothing to set up.
        if (err?.response?.status === 409 || err?.response?.data?.error?.code === 'TOTP_ACTIVE') {
          router.replace('/');
          return;
        }
        if (!cancelled) setError(t.shell.totpSetup.failed);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [router, t]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (code.length !== 6) {
      setError(t.shell.totpSetup.invalid);
      return;
    }
    setSubmitting(true);
    try {
      const res = await adminService.confirmTotp({ code });
      if (res?.success) {
        router.replace('/');
        return;
      }
      setError(t.shell.totpSetup.invalid);
    } catch {
      setError(t.shell.totpSetup.invalid);
      setCode('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050816] flex items-center justify-center p-6 w-full">
      <div className="w-full max-w-md bg-[#0C1224] border border-white/5 rounded-3xl p-8 shadow-2xl space-y-6">
        <div className="text-center space-y-3 flex flex-col items-center">
          <Image src="/DFXLogo.svg" alt="DigitalCap FX" width={160} height={36} priority className="h-9 w-auto object-contain" />
          <p className="text-sm font-bold text-white">{t.shell.totpSetup.title}</p>
          <p className="text-xs text-slate-400">{t.shell.totpSetup.intro}</p>
        </div>

        {loading ? (
          <div className="flex flex-col items-center space-y-3 py-6">
            <Loader2 className="h-8 w-8 text-primary-500 animate-spin" />
            <p className="text-slate-400 text-xs font-mono">{t.shell.totpSetup.loading}</p>
          </div>
        ) : qr ? (
          <form onSubmit={submit} className="space-y-4">
            <div className="flex justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qr} alt="QR code TOTP" width={220} height={220} className="rounded-xl bg-white p-2" />
            </div>
            {secret && (
              <div className="text-center space-y-1">
                <p className="text-[11px] text-slate-400">{t.shell.totpSetup.manual}</p>
                <code className="text-xs text-primary-400 font-bold break-all select-all">{secret}</code>
              </div>
            )}
            <Input
              label={t.shell.totpSetup.code}
              inputMode="numeric"
              autoComplete="one-time-code"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              className="font-mono text-center tracking-[0.5em]"
              required
            />
            {error && (
              <div className="p-3 bg-red-500/15 border border-red-500/25 rounded-xl flex items-center space-x-2 text-xs text-red-400">
                <AlertCircle className="h-4.5 w-4.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}
            <Button type="submit" className="w-full font-bold text-xs" isLoading={submitting}>
              {t.shell.totpSetup.submit}
            </Button>
          </form>
        ) : (
          error && (
            <div className="p-3 bg-red-500/15 border border-red-500/25 rounded-xl flex items-center space-x-2 text-xs text-red-400">
              <AlertCircle className="h-4.5 w-4.5 shrink-0" />
              <span>{error}</span>
            </div>
          )
        )}
      </div>
    </div>
  );
}
