'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { AlertCircle, CheckCircle2, ShieldCheck, Mail, KeyRound, ArrowRight } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import { adminService } from '@/services/admin.service';

export default function AcceptStaffInvitePage() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const initialEmail = searchParams?.get('email') || searchParams?.get('email_address') || '';
  const initialOtp = searchParams?.get('otp') || searchParams?.get('token') || searchParams?.get('code') || '';

  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState(initialOtp);
  const [formError, setFormError] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (initialEmail && !email) setEmail(initialEmail);
    if (initialOtp && !otp) setOtp(initialOtp);
  }, [initialEmail, initialOtp]);

  const acceptMutation = useMutation({
    mutationFn: (payload: { email: string; otp: string }) => adminService.acceptStaffInvite(payload),
    onSuccess: (data) => {
      setIsSuccess(true);
      setSuccessMsg(data?.message || 'Staff invitation successfully accepted! Account linked.');
    },
    onError: (err: any) => {
      const msg = err?.response?.data?.error?.message || err?.response?.data?.message || 'Failed to accept invitation. Please verify your OTP/Token and Email.';
      setFormError(msg);
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const trimmedEmail = email.trim();
    const trimmedOtp = otp.trim();

    if (!trimmedEmail) {
      setFormError('Please enter your invited staff email address.');
      return;
    }

    if (!trimmedOtp) {
      setFormError('Please enter your 6-digit invitation OTP or code.');
      return;
    }

    acceptMutation.mutate({
      email: trimmedEmail,
      otp: trimmedOtp,
    });
  };

  return (
    <div className="min-h-screen bg-[#050816] flex items-center justify-center p-6 relative overflow-hidden w-full">
      {/* Background Ambient Glow Spheres */}
      <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-primary-500/10 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-cyan-500/5 rounded-full blur-[100px] pointer-events-none"></div>

      <div className="w-full max-w-md bg-[#0C1224] border border-white/10 rounded-3xl p-8 shadow-2xl space-y-6 relative z-10">
        {/* Header Branding */}
        <div className="text-center space-y-3 flex flex-col items-center">
          <Image
            src="/DFXLogo.svg"
            alt="DigitalCap FX Logo"
            width={160}
            height={36}
            priority
            className="h-9 w-auto object-contain cursor-default"
          />
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 bg-primary-500/10 border border-primary-500/20 rounded-full">
            <ShieldCheck className="h-3.5 w-3.5 text-primary-400" />
            <span className="text-[10px] font-bold text-primary-400 uppercase tracking-widest block font-sans">
              Staff Acceptance Portal
            </span>
          </div>
        </div>

        {isSuccess ? (
          <div className="space-y-6 text-center py-4 animate-in fade-in zoom-in duration-300">
            <div className="w-16 h-16 bg-emerald-500/15 border border-emerald-500/30 rounded-2xl flex items-center justify-center mx-auto text-emerald-400 shadow-lg shadow-emerald-500/10">
              <CheckCircle2 className="h-9 w-9" />
            </div>

            <div className="space-y-2">
              <h3 className="text-xl font-bold text-white font-sans">Invitation Accepted!</h3>
              <p className="text-xs text-slate-400 leading-relaxed font-sans">
                {successMsg}
              </p>
            </div>

            <div className="p-4 bg-emerald-500/5 border border-emerald-500/10 rounded-2xl text-left text-xs text-slate-300 space-y-1">
              <span className="text-[10px] uppercase font-bold text-emerald-400 tracking-wider block">Next Step</span>
              <p className="text-slate-400 text-xs">
                Log in using your registered phone number and PIN to access administrative features.
              </p>
            </div>

            <Button
              onClick={() => router.push('/login')}
              className="w-full font-bold text-xs py-3 flex items-center justify-center space-x-2"
            >
              <span>Proceed to Login</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-1 text-center">
              <h2 className="text-lg font-bold text-white font-sans">Accept Staff Invitation</h2>
              <p className="text-xs text-slate-400">
                Enter your invited email address and invitation OTP code manually below to activate your staff role.
              </p>
            </div>

            <div className="space-y-4">
              <Input
                label="Staff Email Address"
                type="email"
                placeholder="e.g. staff.name@digitalcapfx.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                leftIcon={<Mail className="h-4 w-4" />}
                required
              />

              <Input
                label="Invitation OTP / Code"
                type="text"
                placeholder="Enter 6-digit code or invite token"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                leftIcon={<KeyRound className="h-4 w-4" />}
                className="font-mono tracking-wider"
                required
              />
            </div>

            {formError && (
              <div className="p-3.5 bg-red-500/15 border border-red-500/25 rounded-xl flex items-center space-x-2 text-xs text-red-400 select-none">
                <AlertCircle className="h-4.5 w-4.5 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <Button
              type="submit"
              className="w-full font-bold text-xs py-3"
              isLoading={acceptMutation.isPending}
            >
              Accept & Link Staff Account
            </Button>

            <div className="text-center pt-2">
              <Link
                href="/login"
                className="text-xs text-slate-400 hover:text-white transition-colors duration-200 inline-flex items-center space-x-1"
              >
                <span>Already accepted? Back to Login</span>
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
