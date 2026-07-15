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

export default function LoginPage() {
  const queryClient = useQueryClient();
  const { setIsLoggedIn, setStaffProfile } = useAdminStore();

  const [loginPhone, setLoginPhone] = useState('+2348086604812');
  const [loginPin, setLoginPin] = useState('123456');
  const [loginError, setLoginError] = useState('');

  const loginMutation = useMutation({
    mutationFn: (payload: { phone: string; pin: string }) => adminService.login(payload),
    onSuccess: (data) => {
      if (data?.success) {
        setIsLoggedIn(true);
        setStaffProfile(data?.data?.user || { phone: loginPhone, role: 'administrator' });
        queryClient.invalidateQueries({ queryKey: ['adminStats'] });
      } else {
        setLoginError(data?.message || 'Login failed. Please check credentials.');
      }
    },
    onError: (err: any) => {
      setLoginError(err.response?.data?.message || 'Unauthorized: Invalid phone or pin.');
    }
  });

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    if (!loginPhone || !loginPin) {
      setLoginError('Phone number and PIN are required.');
      return;
    }
    if (loginPin.length !== 6) {
      setLoginError('PIN must be exactly 6 digits.');
      return;
    }
    loginMutation.mutate({ phone: loginPhone, pin: loginPin });
  };

  return (
    <div className="min-h-screen bg-[#050816] flex items-center justify-center p-6 relative overflow-hidden w-full">
      {/* Glow Spheres */}
      <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-primary-500/10 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-cyan-500/5 rounded-full blur-[100px] pointer-events-none"></div>

      <div className="w-full max-w-md bg-[#0C1224] border border-white/5 rounded-3xl p-8 shadow-2xl space-y-6 relative z-10">
        <div className="text-center space-y-3 flex flex-col items-center">
          <Image
            src="/DFXLogo.svg"
            alt="DigitalCap FX Logo"
            width={160}
            height={36}
            priority
            className="h-9 w-auto object-contain cursor-default"
          />
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block font-sans">
            Operations & Compliance Portal
          </p>
        </div>

        <form onSubmit={handleLoginSubmit} className="space-y-4">
          <PhoneInput 
            label="Phone Number" 
            placeholder="e.g. +2348086604812" 
            value={loginPhone}
            onChange={setLoginPhone}
            required
          />
          <Input 
            label="PIN Code" 
            type="password" 
            placeholder="Enter 6-digit PIN" 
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
            Access Secure Console
          </Button>
        </form>

        {/* Quick Mock Credentials Info for testing */}
        <div className="p-3.5 bg-white/5 border border-white/5 rounded-2xl text-[10px] text-slate-400 space-y-1">
          <span className="font-bold text-white block uppercase tracking-wider">Demo Access</span>
          <p>Admin Mobile: <code className="text-primary-400 font-bold">+2348086604812</code></p>
          <p>Admin PIN: <code className="text-primary-400 font-bold">123456</code></p>
        </div>
      </div>
    </div>
  );
}
