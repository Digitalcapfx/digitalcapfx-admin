'use client';

import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/Button';
import { AlertTriangle, Info, CheckCircle2, ShieldAlert } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useT } from '@/i18n/I18nProvider';

interface ConfirmModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'primary' | 'warning' | 'success';
  isLoading?: boolean;
}

export function ConfirmModal({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmText,
  cancelText,
  variant = 'primary',
  isLoading = false
}: ConfirmModalProps) {
  const t = useT();
  const getIcon = () => {
    switch (variant) {
      case 'danger':
        return <AlertTriangle className="h-6 w-6 text-rose-400" />;
      case 'warning':
        return <ShieldAlert className="h-6 w-6 text-amber-400" />;
      case 'success':
        return <CheckCircle2 className="h-6 w-6 text-emerald-400" />;
      default:
        return <Info className="h-6 w-6 text-primary-400" />;
    }
  };

  const getIconBg = () => {
    switch (variant) {
      case 'danger':
        return 'bg-rose-500/10 border-rose-500/20';
      case 'warning':
        return 'bg-amber-500/10 border-amber-500/20';
      case 'success':
        return 'bg-emerald-500/10 border-emerald-500/20';
      default:
        return 'bg-primary-500/10 border-primary-500/20';
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v && !isLoading) onClose(); }}>
      <DialogContent className="max-w-md p-6 gap-5 select-none text-left font-sans z-[300]">
        <div className="flex items-start space-x-4">
          <div className={cn("p-3 rounded-2xl border shrink-0", getIconBg())}>
            {getIcon()}
          </div>
          <div className="space-y-1.5 pt-0.5">
            <DialogTitle className="text-base font-bold text-white leading-tight">
              {title}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-400 leading-relaxed">
              {description}
            </DialogDescription>
          </div>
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
            {cancelText ?? t.common.cancel}
          </Button>

          <Button
            type="button"
            size="small"
            variant={variant === 'danger' ? 'destructive' : 'primary'}
            onClick={onConfirm}
            isLoading={isLoading}
            className={cn(
              "text-xs font-bold px-4",
              variant === 'success' && "bg-emerald-600 hover:bg-emerald-500 text-white"
            )}
          >
            {confirmText ?? t.common.confirm}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
