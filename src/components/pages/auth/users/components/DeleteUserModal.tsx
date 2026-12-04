'use client';

import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { AlertTriangle, Trash2 } from 'lucide-react';
import { useT } from '@/i18n/I18nProvider';

interface DeleteUserModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  user: {
    id: string;
    name?: string;
    email?: string;
    phone?: string;
  } | null;
  isLoading?: boolean;
}

export function DeleteUserModal({
  open,
  onClose,
  onConfirm,
  user,
  isLoading = false,
}: DeleteUserModalProps) {
  const [keyword, setKeyword] = useState('');
  const t = useT();
  const d = t.users.deleteModal;

  // Reset keyword whenever modal visibility changes
  useEffect(() => {
    if (!open) {
      setKeyword('');
    }
  }, [open]);

  if (!user) return null;

  const userName = user.name || user.email || d.thisUser;
  const isKeywordValid = keyword.trim().toUpperCase() === d.keyword;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isKeywordValid && !isLoading) {
      onConfirm();
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v && !isLoading) onClose(); }}>
      <DialogContent className="max-w-md p-6 space-y-5 select-none text-left font-sans z-[300]">
        <DialogHeader className="space-y-3">
          <div className="flex items-center space-x-3">
            <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 shrink-0">
              <Trash2 className="h-6 w-6" />
            </div>
            <div>
              <DialogTitle className="text-base font-bold text-white leading-tight">
                {d.title}
              </DialogTitle>
              <span className="text-[11px] font-mono text-rose-400 font-bold block mt-0.5">
                {d.danger}
              </span>
            </div>
          </div>

          <DialogDescription className="text-xs text-slate-300 leading-relaxed pt-2">
            {d.intro} <strong className="text-white">{userName}</strong> ({user.id}).
          </DialogDescription>
        </DialogHeader>

        {/* Impact Warning Box */}
        <div className="bg-rose-500/5 border border-rose-500/15 rounded-2xl p-4 text-xs space-y-2 text-slate-300">
          <div className="flex items-center space-x-1.5 text-rose-400 font-bold text-[11px] uppercase tracking-wider font-mono">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{d.willDelete}</span>
          </div>
          <ul className="list-disc list-inside space-y-1 text-[11px] text-slate-400 pl-1">
            {d.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>

        {/* Confirmation Keyword Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-300 block">
              {d.typeBefore} <span className="font-mono text-rose-400 font-bold bg-rose-500/10 px-1.5 py-0.5 rounded border border-rose-500/20">{d.keyword}</span> {d.typeAfter}
            </label>
            <Input
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder={d.placeholder}
              autoFocus
              className="font-mono text-sm tracking-wider border-rose-500/30 focus:border-rose-500"
            />
          </div>

          <div className="flex items-center justify-end space-x-3 pt-3 border-t border-white/5">
            <Button
              type="button"
              variant="ghost"
              size="small"
              onClick={onClose}
              disabled={isLoading}
              className="text-xs"
            >
              {t.common.cancel}
            </Button>

            <Button
              type="submit"
              size="small"
              variant="destructive"
              disabled={!isKeywordValid || isLoading}
              isLoading={isLoading}
              className="text-xs font-bold px-4 bg-rose-600 hover:bg-rose-700 text-white"
            >
              {d.submit}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
