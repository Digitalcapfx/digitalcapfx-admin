'use client';

import React, { useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { ConfirmModal } from '@/components/shared/ConfirmModal';
import { Edit, UserX, UserCheck, Trash2, Mail, Send, Ban, Link as LinkIcon } from 'lucide-react';
import { toast } from 'sonner';

interface StaffCardGridProps {
  staffList: any[];
  isLoading: boolean;
  onEditStaff: (id: string) => void;
  onDisableStaff: (id: string) => void;
  onEnableStaff: (id: string) => void;
  onRemoveStaff: (id: string) => void;
  onResendInvite?: (id: string) => void;
  onRevokeInvite?: (id: string) => void;
  isDisablePending: boolean;
  isEnablePending: boolean;
  isRemovePending: boolean;
}

export function StaffCardGrid({
  staffList,
  isLoading,
  onEditStaff,
  onDisableStaff,
  onEnableStaff,
  onRemoveStaff,
  onResendInvite,
  onRevokeInvite,
  isDisablePending,
  isEnablePending,
  isRemovePending
}: StaffCardGridProps) {
  const [actionConfirm, setActionConfirm] = useState<{
    type: 'disable' | 'enable' | 'remove' | 'resend' | 'revoke';
    id: string;
    email: string;
    title: string;
    description: string;
    variant: 'danger' | 'primary' | 'warning' | 'success';
  } | null>(null);

  if (isLoading) {
    return (
      <div className="bg-[#0C1224] border border-white/5 rounded-3xl p-12 text-center text-xs text-slate-400 animate-pulse font-sans">
        Loading operational staff accounts...
      </div>
    );
  }

  if (staffList.length === 0) {
    return (
      <div className="bg-[#0C1224] border border-white/5 rounded-3xl p-12 text-center text-xs text-slate-500 font-sans">
        No staff records found.
      </div>
    );
  }

  const handleExecuteConfirm = () => {
    if (!actionConfirm) return;
    const { type, id } = actionConfirm;

    if (type === 'disable') onDisableStaff(id);
    if (type === 'enable') onEnableStaff(id);
    if (type === 'remove') onRemoveStaff(id);
    if (type === 'resend' && onResendInvite) onResendInvite(id);
    if (type === 'revoke' && onRevokeInvite) onRevokeInvite(id);

    setActionConfirm(null);
  };

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-left font-sans">
        {staffList.map((staff: any) => {
          const id = staff.id || staff.userId || staff.user_id;
          const email = staff.email || 'Staff User';
          const role = staff.role || 'operator';
          const department = staff.department;

          const isActive = staff.isActive !== undefined ? staff.isActive : staff.is_active;
          const isPendingInvite = staff.status === 'invited' || staff.status === 'pending';

          const createdAt = staff.createdAt || staff.created_at;
          const customPermissions = staff.customPermissions || staff.custom_permissions;

          return (
            <div key={id} className="bg-[#0C1224] border border-white/5 rounded-3xl p-5 shadow-xl space-y-4 flex flex-col justify-between hover:border-white/10 transition">
              <div className="space-y-3">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <h4 className="font-bold text-sm text-white flex items-center space-x-2">
                      <Mail className="h-3.5 w-3.5 text-primary-400 shrink-0" />
                      <span>{email}</span>
                    </h4>

                    <div className="flex items-center space-x-2 mt-1">
                      <span className="text-[10px] text-slate-400 font-mono font-bold uppercase">
                        Role: {role}
                      </span>
                      {department && (
                        <span className="text-[10px] text-slate-500 font-mono">
                          • {department}
                        </span>
                      )}
                    </div>
                  </div>

                  <Badge variant={isPendingInvite ? 'pending' : isActive ? 'active' : 'inactive'}>
                    {isPendingInvite ? 'Invited' : isActive ? 'Active' : 'Suspended'}
                  </Badge>
                </div>

                {Array.isArray(customPermissions) && customPermissions.length > 0 && (
                  <div className="text-[10px] space-y-1.5 bg-black/20 p-3 rounded-2xl border border-white/5">
                    <span className="text-slate-500 uppercase block tracking-wide font-bold font-mono text-[9px]">
                      Permission Overrides
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {customPermissions.map((perm: any, pIdx: number) => {
                        const permStr = typeof perm === 'string' ? perm : String(perm?.value || perm?.name || '');
                        return (
                          <span key={permStr || pIdx} className="bg-primary-500/10 border border-primary-500/20 text-primary-400 px-2 py-0.5 rounded text-[8px] font-mono">
                            {permStr}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between border-t border-white/5 pt-3.5 text-xs">
                <span className="font-mono text-[10px] text-slate-500">
                  {createdAt ? `Joined ${new Date(createdAt).toLocaleDateString()}` : 'Active Node'}
                </span>

                <div className="flex items-center space-x-3">
                  <button
                    onClick={() => onEditStaff(id)}
                    className="flex items-center space-x-1 font-bold text-primary-400 hover:text-primary-300 hover:underline cursor-pointer"
                  >
                    <Edit className="h-3.5 w-3.5" />
                    <span>Edit Permission</span>
                  </button>

                  {isPendingInvite ? (
                    <>
                      <button
                        onClick={() => {
                          const link = `${window.location.origin}/accept-invite?email=${encodeURIComponent(email)}`;
                          navigator.clipboard.writeText(link);
                          toast.success(`Invitation link copied for ${email}`);
                        }}
                        className="flex items-center space-x-1 font-bold text-amber-400 hover:text-amber-300 hover:underline cursor-pointer"
                        title="Copy Invitation Link"
                      >
                        <LinkIcon className="h-3.5 w-3.5" />
                        <span>Copy Link</span>
                      </button>

                      {onResendInvite && (
                        <button
                          onClick={() => setActionConfirm({
                            type: 'resend',
                            id,
                            email,
                            title: 'Resend Invitation',
                            description: `Resend invitation email to ${email}?`,
                            variant: 'primary'
                          })}
                          className="flex items-center space-x-1 font-bold text-cyan-400 hover:text-cyan-300 hover:underline cursor-pointer"
                        >
                          <Send className="h-3.5 w-3.5" />
                          <span>Resend</span>
                        </button>
                      )}

                      {onRevokeInvite && (
                        <button
                          onClick={() => setActionConfirm({
                            type: 'revoke',
                            id,
                            email,
                            title: 'Revoke Invitation',
                            description: `Are you sure you want to revoke the pending invitation for ${email}?`,
                            variant: 'danger'
                          })}
                          className="flex items-center space-x-1 font-bold text-rose-400 hover:text-rose-300 hover:underline cursor-pointer"
                        >
                          <Ban className="h-3.5 w-3.5" />
                          <span>Revoke</span>
                        </button>
                      )}
                    </>
                  ) : isActive ? (
                    <button
                      onClick={() => setActionConfirm({
                        type: 'disable',
                        id,
                        email,
                        title: 'Suspend Staff Account',
                        description: `Are you sure you want to suspend access for ${email}? They will be logged out and blocked from the admin panel.`,
                        variant: 'danger'
                      })}
                      className="flex items-center space-x-1 font-bold text-rose-400 hover:text-rose-300 hover:underline cursor-pointer"
                    >
                      <UserX className="h-3.5 w-3.5" />
                      <span>Suspend</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => setActionConfirm({
                        type: 'enable',
                        id,
                        email,
                        title: 'Reactivate Staff Account',
                        description: `Are you sure you want to reactivate access for ${email}? They will regain login entry to the admin portal.`,
                        variant: 'success'
                      })}
                      className="flex items-center space-x-1 font-bold text-emerald-400 hover:text-emerald-300 hover:underline cursor-pointer"
                    >
                      <UserCheck className="h-3.5 w-3.5" />
                      <span>Reactivate</span>
                    </button>
                  )}

                  <button
                    onClick={() => setActionConfirm({
                      type: 'remove',
                      id,
                      email,
                      title: 'Remove Staff Account',
                      description: `Are you sure you want to permanently remove staff member ${email}? This action cannot be undone.`,
                      variant: 'danger'
                    })}
                    className="flex items-center space-x-1 font-bold text-slate-500 hover:text-rose-400 hover:underline cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* CONFIRMATION MODAL */}
      {actionConfirm && (
        <ConfirmModal
          open={Boolean(actionConfirm)}
          onClose={() => setActionConfirm(null)}
          onConfirm={handleExecuteConfirm}
          title={actionConfirm.title}
          description={actionConfirm.description}
          variant={actionConfirm.variant}
          confirmText="Confirm Action"
          isLoading={isDisablePending || isEnablePending || isRemovePending}
        />
      )}
    </>
  );
}
