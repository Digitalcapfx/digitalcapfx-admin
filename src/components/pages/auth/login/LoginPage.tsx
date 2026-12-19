'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { useAdminStore } from '@/store/useAdminStore';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import PhoneInput from '@/components/ui/PhoneInput';
import { AlertCircle } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { adminService } from '@/services/admin.service';
import { useT } from '@/i18n/I18nProvider';
import { LanguageSwitcher } from '@/components/shared/LanguageSwitcher';

export default function LoginPage() {
  const queryClient = useQueryClient();
  const t = useT();
  const { setIsLoggedIn, setStaffProfile } = useAdminStore();

  const [loginPhone, setLoginPhone] = useState('');
  const [loginPin, setLoginPin] = useState('');
  const [loginError, setLoginError] = useState('');
  // Step 2 of the login when the staff member has TOTP enabled.
  const [totpRef, setTotpRef] = useState<string | null>(null);
  const [totpCode, setTotpCode] = useState('');

  const finishLogin = (data: any) => {
    setIsLoggedIn(true);
    setStaffProfile(data?.data?.user || { phone: loginPhone, role: 'administrator' });
    queryClient.invalidateQueries({ queryKey: ['adminStats'] });
  };

  const loginMutation = useMutation({
    mutationFn: (payload: { phone: string; pin: string }) => adminService.login(payload),
    onSuccess: (data) => {
      if (data?.success && (data?.data?.requires_2fa || data?.data?.requires2fa) && data?.data?.ref) {
        setTotpRef(data.data.ref);
        setLoginPin('');
      } else if (data?.success) {
        finishLogin(data);
      } else {
        setLoginError(data?.message || t.shell.login.failed);
      }
    },
    onError: (err: any) => {
      setLoginError(err.response?.data?.message || t.shell.login.unauthorized);
    }
  });

  const totpMutation = useMutation({
    mutationFn: (payload: { ref: string; code: string }) => adminService.completeTotpLogin(payload),
    onSuccess: (data) => {
      if (data?.success) {
        finishLogin(data);
      } else {
        setLoginError(t.shell.login.totpInvalid);
      }
    },
    onError: (err: any) => {
      setTotpCode('');
      setLoginError(err.response?.data?.error?.message || t.shell.login.totpInvalid);
    },
  });

  const handleTotpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    if (!totpRef || totpCode.length !== 6) {
      setLoginError(t.shell.login.totpInvalid);
      return;
    }
    totpMutation.mutate({ ref: totpRef, code: totpCode });
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    if (!loginPhone || !loginPin) {
      setLoginError(t.shell.login.required);
      return;
    }
    if (loginPin.length !== 6) {
      setLoginError(t.shell.login.pinLength);
      return;
    }
    loginMutation.mutate({ phone: loginPhone, pin: loginPin });
  };

  return (
    <div className="min-h-screen bg-[#050816] flex items-center justify-center p-6 relative overflow-hidden w-full">
      {/* Glow Spheres */}
      <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-primary-500/10 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-cyan-500/5 rounded-full blur-[100px] pointer-events-none"></div>

      <LanguageSwitcher className="absolute top-6 right-6 z-20" />

      <div className="w-full max-w-md bg-[#0C1224] border border-white/5 rounded-3xl p-8 shadow-2xl space-y-6 relative z-10">
        <div className="text-center space-y-3 flex flex-col items-center">
          <Image
            src="/DFXLogo.svg"
            alt={t.shell.layout.logoAlt}
            width={160}
            height={36}
            priority
            className="h-9 w-auto object-contain cursor-default"
          />
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block font-sans">
            {t.shell.login.portal}
          </p>
        </div>

        {totpRef ? (
          <form onSubmit={handleTotpSubmit} className="space-y-4">
            <div className="space-y-1 text-center">
              <p className="text-sm font-bold text-white">{t.shell.login.totpTitle}</p>
              <p className="text-xs text-slate-400">{t.shell.login.totpHelp}</p>
            </div>
            <Input
              label={t.shell.login.totpCode}
              inputMode="numeric"
              autoComplete="one-time-code"
              autoFocus
              value={totpCode}
              onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              className="font-mono text-center tracking-[0.5em]"
              required
            />
            {loginError && (
              <div className="p-3 bg-red-500/15 border border-red-500/25 rounded-xl flex items-center space-x-2 text-xs text-red-400 select-none">
                <AlertCircle className="h-4.5 w-4.5 shrink-0" />
                <span>{loginError}</span>
              </div>
            )}
            <Button type="submit" className="w-full font-bold text-xs" isLoading={totpMutation.isPending}>
              {t.shell.login.totpSubmit}
            </Button>
            <button
              type="button"
              className="w-full text-xs text-slate-400 hover:text-white"
              onClick={() => { setTotpRef(null); setTotpCode(''); setLoginError(''); }}
            >
              {t.shell.login.back}
            </button>
          </form>
        ) : (
        <form onSubmit={handleLoginSubmit} className="space-y-4">
          <PhoneInput
            label={t.shell.login.phone}
            placeholder={t.shell.login.phonePlaceholder}
            value={loginPhone}
            onChange={setLoginPhone}
            required
          />
          <Input
            label={t.shell.login.pin}
            type="password"
            placeholder={t.shell.login.pinPlaceholder}
            value={loginPin}
            onChange={(e) => {
              const val = e.target.value.replace(/\D/g, '');
              if (val.length <= 6) {
                setLoginPin(val);
              }
            }}
            className="font-mono text-xs"
            required
          />

          {loginError && (
            <div className="p-3 bg-red-500/15 border border-red-500/25 rounded-xl flex items-center space-x-2 text-xs text-red-400 select-none">
              <AlertCircle className="h-4.5 w-4.5 shrink-0" />
              <span>{loginError}</span>
            </div>
          )}

          <Button
            type="submit"
            className="w-full font-bold text-xs"
            isLoading={loginMutation.isPending}
          >
            {t.shell.login.submit}
          </Button>
        </form>
        )}
      </div>
    </div>
  );
}
