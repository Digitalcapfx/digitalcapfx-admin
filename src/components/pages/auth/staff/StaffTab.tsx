'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminService, StaffInviteRequest, UpdateStaffRequest } from '@/services/admin.service';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { PlusCircle, Loader2, ShieldAlert, Edit, UserX, UserCheck } from 'lucide-react';
import { toast } from 'sonner';

export default function StaffTab() {
  const queryClient = useQueryClient();

  // Invite staff states
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('operator');
  const [invitePermissions, setInvitePermissions] = useState<string[]>([]);
  const [isInviting, setIsInviting] = useState(false);

  // Edit staff states
  const [editingStaffId, setEditingStaffId] = useState<string | null>(null);
  const [editRole, setEditRole] = useState('');
  const [editPermissions, setEditPermissions] = useState<string[]>([]);

  // Queries
  const staffQuery = useQuery({
    queryKey: ['adminStaff'],
    queryFn: () => adminService.getStaff(),
  });

  const rolesQuery = useQuery({
    queryKey: ['adminRoles'],
    queryFn: () => adminService.getRoles(),
  });

  const permissionsQuery = useQuery({
    queryKey: ['adminPermissions'],
    queryFn: () => adminService.getPermissions(),
  });

  const staffDetailQuery = useQuery({
    queryKey: ['adminStaffDetail', editingStaffId],
    queryFn: async () => {
      const res = await adminService.getStaffDetail(editingStaffId!);
      if (res?.success && res?.data) {
        setEditRole(res.data.role || '');
        setEditPermissions(res.data.customPermissions || []);
      }
      return res;
    },
    enabled: !!editingStaffId,
  });

  // Mutations
  const inviteStaffMutation = useMutation({
    mutationFn: (payload: StaffInviteRequest) => adminService.inviteStaff(payload),
    onSuccess: () => {
      toast.success('Staff invitation dispatched via email.');
      setInviteEmail('');
      setInvitePermissions([]);
      setIsInviting(false);
      queryClient.invalidateQueries({ queryKey: ['adminStaff'] });
    },
    onError: () => toast.error('Failed to invite staff member.')
  });

  const updateStaffMutation = useMutation({
    mutationFn: (payload: { id: string; req: UpdateStaffRequest }) => adminService.updateStaff(payload.id, payload.req),
    onSuccess: () => {
      toast.success('Staff permissions updated successfully.');
      setEditingStaffId(null);
      setEditPermissions([]);
      queryClient.invalidateQueries({ queryKey: ['adminStaff'] });
    },
    onError: () => toast.error('Failed to update staff permissions.')
  });

  const disableStaffMutation = useMutation({
    mutationFn: (id: string) => adminService.disableStaff(id),
    onSuccess: () => {
      toast.success('Staff member account suspended.');
      queryClient.invalidateQueries({ queryKey: ['adminStaff'] });
    },
    onError: () => toast.error('Failed to suspend staff account.')
  });

  const enableStaffMutation = useMutation({
    mutationFn: (id: string) => adminService.enableStaff(id),
    onSuccess: () => {
      toast.success('Staff member account reactivated.');
      queryClient.invalidateQueries({ queryKey: ['adminStaff'] });
    },
    onError: () => toast.error('Failed to reactivate staff account.')
  });

  // Fallback Roles & Permissions if API lists are empty
  const fallbackRoles = [
    { name: 'admin', label: 'Administrator', description: 'Full access to all modules and configurations' },
    { name: 'compliance', label: 'Compliance Officer', description: 'Access to KYC audits and reports' },
    { name: 'support', label: 'Customer Support', description: 'Access to user directory and queries resolution' },
    { name: 'finance', label: 'Finance Controller', description: 'Manage liquidity reserves and rates' },
    { name: 'readonly', label: 'Read-Only Viewer', description: 'No write permissions' },
  ];

  const fallbackPermissions = [
    { value: '*', label: 'Full Root Access (*)' },
    { value: 'users:read', label: 'Read User Profiles' },
    { value: 'users:write', label: 'Write User Details / Reset KYC' },
    { value: 'kyc:read', label: 'Read KYC submissions' },
    { value: 'kyc:write', label: 'Approve / Reject KYC documents' },
    { value: 'limits:read', label: 'Read daily limit caps' },
    { value: 'limits:write', label: 'Write limit overrides' },
    { value: 'staff:read', label: 'Read staff list' },
    { value: 'staff:write', label: 'Edit / Suspend staff credentials' },
    { value: 'rates:read', label: 'View FX withdrawal rates' },
    { value: 'rates:write', label: 'Modify withdrawal FX rates' },
  ];

  // Resolve active list
  const rolesList = rolesQuery.data?.success && Array.isArray(rolesQuery.data.data) ? rolesQuery.data.data : fallbackRoles;
  
  // Resolve permissions catalog format (flatten permissions object)
  const permissionsList = (() => {
    if (permissionsQuery.data?.success && typeof permissionsQuery.data.data === 'object') {
      const dataObj = permissionsQuery.data.data;
      const list: { value: string; label: string }[] = [];
      Object.keys(dataObj).forEach((grp) => {
        if (Array.isArray(dataObj[grp])) {
          dataObj[grp].forEach((perm: string) => {
            list.push({ value: perm, label: perm });
          });
        }
      });
      if (list.length > 0) return list;
    }
    return fallbackPermissions;
  })();

  const handleInviteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail) {
      toast.error('Email is required.');
      return;
    }
    inviteStaffMutation.mutate({
      email: inviteEmail,
      role: inviteRole
    });
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStaffId) return;
    updateStaffMutation.mutate({
      id: editingStaffId,
      req: {
        role: editRole,
        customPermissions: editPermissions,
      }
    });
  };

  const handlePermissionToggle = (perm: string, isEditMode: boolean) => {
    if (isEditMode) {
      if (editPermissions.includes(perm)) {
        setEditPermissions(editPermissions.filter(p => p !== perm));
      } else {
        setEditPermissions([...editPermissions, perm]);
      }
    } else {
      if (invitePermissions.includes(perm)) {
        setInvitePermissions(invitePermissions.filter(p => p !== perm));
      } else {
        setInvitePermissions([...invitePermissions, perm]);
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between border-b border-white/5 pb-3">
        <div>
          <h3 className="font-bold text-base text-white">Internal Staff Directory</h3>
          <p className="text-xs text-slate-400">List operational accounts, suspend nodes, and edit granular permissions</p>
        </div>

        <Button 
          size="small" 
          leftIcon={<PlusCircle className="h-4 w-4" />}
          onClick={() => setIsInviting(true)}
        >
          Invite Staff Member
        </Button>
      </div>

      {/* Invite Form Overlay */}
      {isInviting && (
        <div className="bg-[#0C1224] border border-[#131B30] rounded-3xl p-5 shadow-2xl space-y-4">
          <div className="flex items-center justify-between border-b border-white/5 pb-3">
            <h4 className="font-bold text-xs text-white uppercase tracking-wider">Invite New Staff Node</h4>
            <button 
              onClick={() => setIsInviting(false)} 
              className="text-xs text-slate-500 hover:text-white"
            >
              Close
            </button>
          </div>

          <form onSubmit={handleInviteSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
              <div className="md:col-span-2">
                <Input 
                  label="Staff Email Address" 
                  placeholder="Enter invitee email (e.g. employee@digitalcapfx.com)" 
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5 text-left">
                <label className="text-xs font-semibold text-slate-400 block tracking-wide select-none">Assigned Role</label>
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value)}
                  className="w-full h-[52px] rounded-[12px] bg-black/30 border border-white/10 px-4 text-xs text-white focus:outline-none focus:border-primary-500/80 cursor-pointer"
                >
                  {rolesList.map((r: any) => (
                    <option key={r.name} value={r.name}>{r.label || r.name}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Custom Permissions Checklist */}
            <div className="space-y-2 border-t border-white/5 pt-3">
              <label className="text-xs font-semibold text-slate-400 block select-none">Granular Permission Matrix overrides (Optional)</label>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 bg-black/20 p-4 rounded-2xl border border-white/5 max-h-48 overflow-y-auto">
                {permissionsList.map((p) => (
                  <label key={p.value} className="flex items-center space-x-2 text-xs text-slate-300 hover:text-white transition cursor-pointer select-none">
                    <input 
                      type="checkbox"
                      checked={invitePermissions.includes(p.value)}
                      onChange={() => handlePermissionToggle(p.value, false)}
                      className="rounded border-white/10 text-primary-500 bg-black/40 focus:ring-primary-500"
                    />
                    <span>{p.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2">
              <Button 
                size="small" 
                variant="ghost" 
                onClick={() => setIsInviting(false)}
              >
                Cancel
              </Button>
              <Button 
                type="submit"
                size="small" 
                isLoading={inviteStaffMutation.isPending}
              >
                Dispatch Invite
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Staff list */}
      {staffQuery.isLoading ? (
        <div className="py-24 text-center text-slate-500 animate-pulse text-xs">Loading operational staff...</div>
      ) : (() => {
        const staffResponse = staffQuery.data?.data || {};
        const staffList = staffResponse.staff || [];

        if (!staffQuery.data?.success || !Array.isArray(staffList) || staffList.length === 0) {
          return <div className="py-24 text-center text-slate-550 text-xs">No staff records found.</div>;
        }

        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {staffList.map((staff: any) => (
              <div key={staff.id} className="bg-[#0C1224] border border-white/5 rounded-2xl p-5 shadow-lg space-y-4">
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-bold text-xs text-white">{staff.email}</h4>
                    <span className="text-[9px] text-slate-550 font-mono tracking-wider block mt-0.5 font-bold uppercase">Role: {staff.role}</span>
                  </div>
                  <Badge variant={staff.isActive ? 'active' : 'inactive'}>
                    {staff.isActive ? 'Active' : 'Suspended'}
                  </Badge>
                </div>

                {staff.customPermissions && staff.customPermissions.length > 0 && (
                  <div className="text-[10px] space-y-1">
                    <span className="text-slate-500 uppercase block tracking-wide font-bold">Override Permissions:</span>
                    <div className="flex flex-wrap gap-1">
                      {staff.customPermissions.map((perm: string) => (
                        <span key={perm} className="bg-primary-500/10 border border-primary-500/20 text-primary-400 px-2 py-0.5 rounded text-[8px] font-mono">
                          {perm}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between border-t border-white/5 pt-3.5 text-[10px]">
                  <span className="font-mono text-slate-500">Joined {new Date(staff.createdAt).toLocaleDateString()}</span>
                  
                  <div className="flex items-center space-x-3.5">
                    <button
                      onClick={() => setEditingStaffId(staff.id)}
                      className="flex items-center space-x-1 font-bold text-primary-400 hover:text-primary-350 hover:underline cursor-pointer"
                    >
                      <Edit className="h-3 w-3" />
                      <span>Edit RBAC</span>
                    </button>

                    {staff.isActive ? (
                      <button
                        onClick={() => {
                          if (confirm(`Suspend staff access for ${staff.email}?`)) {
                            disableStaffMutation.mutate(staff.id);
                          }
                        }}
                        className="flex items-center space-x-1 font-bold text-red-400 hover:text-red-350 hover:underline cursor-pointer"
                      >
                        <UserX className="h-3 w-3" />
                        <span>Suspend</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => {
                          if (confirm(`Reactivate staff access for ${staff.email}?`)) {
                            enableStaffMutation.mutate(staff.id);
                          }
                        }}
                        className="flex items-center space-x-1 font-bold text-emerald-400 hover:text-emerald-350 hover:underline cursor-pointer"
                      >
                        <UserCheck className="h-3 w-3" />
                        <span>Reactivate</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        );
      })()}

      {/* EDIT STAFF MODAL */}
      {editingStaffId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-xl bg-[#0C1224] border border-white/10 rounded-3xl p-6 shadow-2xl space-y-4 text-left select-none max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-white/5 pb-3">
              <div className="flex items-center space-x-2 text-white">
                <ShieldAlert className="h-5 w-5 text-primary-400" />
                <h4 className="font-bold text-sm uppercase tracking-wider">Modify Staff Role & Permissions</h4>
              </div>
              <button 
                onClick={() => { setEditingStaffId(null); setEditPermissions([]); }}
                className="text-xs text-slate-500 hover:text-white"
              >
                Close
              </button>
            </div>

            {staffDetailQuery.isLoading ? (
              <div className="py-12 text-center text-xs text-slate-550 animate-pulse">
                <Loader2 className="h-8 w-8 text-primary-500 animate-spin mx-auto mb-2" />
                <span>Loading staff configuration profile...</span>
              </div>
            ) : (
              <form onSubmit={handleEditSubmit} className="space-y-4 pt-1">
                <div className="space-y-1.5 text-left">
                  <label className="text-xs font-semibold text-slate-400 block tracking-wide select-none">Assigned Role</label>
                  <select
                    value={editRole}
                    onChange={(e) => setEditRole(e.target.value)}
                    className="w-full h-[52px] rounded-[12px] bg-black/30 border border-white/10 px-4 text-xs text-white focus:outline-none focus:border-primary-500/80 cursor-pointer"
                  >
                    {rolesList.map((r: any) => (
                      <option key={r.name} value={r.name}>{r.label || r.name}</option>
                    ))}
                  </select>
                </div>

                {/* Custom Permissions Checklist */}
                <div className="space-y-2 border-t border-white/5 pt-3">
                  <label className="text-xs font-semibold text-slate-400 block select-none">Granular Permission Matrix overrides (Optional)</label>
                  <div className="grid grid-cols-2 gap-3 bg-black/20 p-4 rounded-2xl border border-white/5 max-h-48 overflow-y-auto">
                    {permissionsList.map((p) => (
                      <label key={p.value} className="flex items-center space-x-2 text-xs text-slate-300 hover:text-white transition cursor-pointer select-none">
                        <input 
                          type="checkbox"
                          checked={editPermissions.includes(p.value)}
                          onChange={() => handlePermissionToggle(p.value, true)}
                          className="rounded border-white/10 text-primary-500 bg-black/40 focus:ring-primary-500"
                        />
                        <span>{p.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end space-x-2 pt-2 border-t border-white/5">
                  <Button 
                    type="button"
                    size="small" 
                    variant="ghost" 
                    onClick={() => { setEditingStaffId(null); setEditPermissions([]); }}
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="submit"
                    size="small"
                    isLoading={updateStaffMutation.isPending}
                  >
                    Save Changes
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
