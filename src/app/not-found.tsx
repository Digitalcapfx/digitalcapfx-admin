'use client'

import React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ShieldAlert, LayoutDashboard, Lock, Server } from 'lucide-react'

export default function NotFound() {
  const router = useRouter()

  return (
    <div className="min-h-screen bg-[#050816] text-white flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Glow effects */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-red-500/10 rounded-full blur-[130px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/3 w-[350px] h-[350px] bg-primary-500/10 rounded-full blur-[110px] pointer-events-none" />

      <div className="relative z-10 max-w-lg w-full text-center space-y-6 bg-[#0C1224] border border-[#1E293B] p-8 md:p-10 rounded-3xl shadow-2xl backdrop-blur-md">
        
        {/* Visual Badge */}
        <div className="mx-auto w-16 h-16 rounded-2xl bg-red-500/10 border border-red-500/25 flex items-center justify-center text-red-400">
          <ShieldAlert className="w-8 h-8" />
        </div>

        {/* Title & info */}
        <div className="space-y-2">
          <span className="text-[10px] font-mono font-bold tracking-widest text-red-400 uppercase bg-red-500/10 border border-red-500/20 px-3 py-1 rounded-full">
            404 - ROUTE NOT FOUND
          </span>
          <h1 className="text-2xl md:text-3xl font-black text-white font-satoshi tracking-tight">
            Console Endpoint Missing
          </h1>
          <p className="text-slate-400 text-xs md:text-sm font-sans leading-relaxed">
            The requested operations or compliance route does not exist, has been restricted, or was moved within the DFX Back-Office Console.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            onClick={() => router.back()}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-10 px-5 rounded-xl text-xs font-bold bg-[#131B30] border border-white/10 text-slate-200 hover:text-white hover:bg-white/10 transition cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-slate-400" />
            <span>Go Back</span>
          </button>

          <Link
            href="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-10 px-5 rounded-xl text-xs font-bold bg-brand-gradient text-white hover:opacity-95 shadow-md transition cursor-pointer"
          >
            <LayoutDashboard className="w-4 h-4" />
            <span>Overview Console</span>
          </Link>
        </div>

        {/* System security footer */}
        <div className="pt-4 border-t border-white/5 flex items-center justify-center gap-2 text-[10px] text-slate-500 font-mono">
          <Lock className="w-3 h-3 text-slate-500" />
          <span>DigitalCap FX Internal Operations Console v2.4</span>
        </div>

      </div>
    </div>
  )
}
