'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { ShieldAlert, Loader2, Shield } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StaffRbacModalProps {
  editingStaffId: string | null;
  staffDetailQuery: any;
  onClose: () => void;
  onUpdateStaff: (payload: { id: string; req: { role: string; customPermissions?: string[]; department?: string } }) => void;
  isUpdating: boolean;
  rolesList: any[];
  permissionsGroups: any[];
  departmentsList: any[];
}

export function StaffRbacModal({
  editingStaffId,
  staffDetailQuery,
  onClose,
  onUpdateStaff,
  isUpdating,
  rolesList,
  permissionsGroups,
  departmentsList
}: StaffRbacModalProps) {
  const assignableRoles = rolesList.filter((r) => r.assignable !== false);

  const [role, setRole] = useState('');
  const [department, setDepartment] = useState('');
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);

  const rawStaffDetail = staffDetailQuery.data;
  const staffData = rawStaffDetail?.data || rawStaffDetail || {};

  useEffect(() => {
    if (rawStaffDetail) {
      const data = rawStaffDetail.data || rawStaffDetail;
      const defaultRole = assignableRoles[0]?.role || assignableRoles[0]?.name || 'operator';
      setRole(data.role || defaultRole);
      setDepartment(data.department || '');
      setSelectedPermissions(
        Array.isArray(data.customPermissions) 
          ? data.customPermissions 
          : Array.isArray(data.custom_permissions) 
          ? data.custom_permissions 
          : []
      );
    }
  }, [rawStaffDetail]);

  if (!editingStaffId) return null;

  const selectedRoleObj = rolesList.find((r) => (r.role || r.name) === role);

  const handleRoleChange = (newRole: string) => {
    setRole(newRole);
    const rObj = rolesList.find((r) => (r.role || r.name) === newRole);
    if (rObj && Array.isArray(rObj.permissions)) {
      setSelectedPermissions([...rObj.permissions]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateStaff({
      id: editingStaffId,
      req: {
        role,
        department: department.trim() || undefined,
        customPermissions: selectedPermissions
      }
    });
  };

  const isPermissionGranted = (group: any, permKey: string) => {
    if (selectedPermissions.includes('*')) return true;
    if (group.wildcard && selectedPermissions.includes(group.wildcard)) return true;
    return selectedPermissions.includes(permKey);
  };

  const handleToggleGroupWildcard = (group: any) => {
    const wildcard = group.wildcard;
    const actions = Array.isArray(group.permissions) ? group.permissions.map((p: any) => p.key || p.value) : [];

    const isWildcardSelected = selectedPermissions.includes(wildcard);

    if (isWildcardSelected) {
      setSelectedPermissions(selectedPermissions.filter((p) => p !== wildcard && !actions.includes(p)));
    } else {
      const newPerms = new Set([...selectedPermissions, wildcard, ...actions]);
      setSelectedPermissions(Array.from(newPerms));
    }
  };

  const handleToggleAction = (group: any, permKey: string) => {
    const wildcard = group.wildcard;
    const actions = Array.isArray(group.permissions) ? group.permissions.map((p: any) => p.key || p.value) : [];

    let updated: string[];

    if (selectedPermissions.includes(permKey)) {
      updated = selectedPermissions.filter((p) => p !== permKey && p !== wildcard && p !== '*');
    } else {
      updated = [...selectedPermissions, permKey];
      const allChecked = actions.every((a: string) => updated.includes(a));
      if (allChecked && wildcard && !updated.includes(wildcard)) {
        updated.push(wildcard);
      }
    }

    setSelectedPermissions(updated);
  };

  return (
    <Dialog open={Boolean(editingStaffId)} onOpenChange={(val) => { if (!val && !isUpdating) onClose(); }}>
      <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto scrollbar-thin p-6 gap-5 select-none text-left font-sans z-[200]">
        <DialogHeader className="border-b border-white/5 pb-3">
          <DialogTitle className="text-base font-bold text-white flex items-center space-x-2">
            <ShieldAlert className="h-5 w-5 text-primary-400" />
            <span>Modify Staff Role & Permissions Matrix</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-400 font-mono">
            {staffData.email ? `Configuring RBAC privileges for ${staffData.email}` : `Staff ID: ${editingStaffId}`}
          </DialogDescription>
        </DialogHeader>

        {staffDetailQuery.isLoading ? (
          <div className="py-16 text-center text-xs text-slate-400 animate-pulse space-y-2">
            <Loader2 className="h-8 w-8 text-primary-400 animate-spin mx-auto" />
            <span>Fetching staff permission records...</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5 text-left">
                <label className="text-xs font-semibold text-slate-400 block tracking-wide select-none">Assigned Role</label>
                <select
                  value={role}
                  onChange={(e) => handleRoleChange(e.target.value)}
                  className="w-full h-[52px] rounded-[12px] bg-black/30 border border-white/10 px-4 text-xs text-white focus:outline-none focus:border-primary-500/80 cursor-pointer font-sans"
                >
                  {assignableRoles.map((r, idx) => {
                    const roleKey = r.role || r.name || idx;
                    const label = r.label || roleKey;
                    return <option key={roleKey} value={roleKey}>{label}</option>;
                  })}
                </select>
              </div>

              <div className="space-y-1.5 text-left">
                <label className="text-xs font-semibold text-slate-400 block tracking-wide select-none">Department (Optional)</label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full h-[52px] rounded-[12px] bg-black/30 border border-white/10 px-4 text-xs text-white focus:outline-none focus:border-primary-500/80 cursor-pointer font-sans"
                >
                  <option value="">No Department</option>
                  {departmentsList.map((d: any) => (
                    <option key={d.id || d.name} value={d.name}>{d.name}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Role Description Banner */}
            {selectedRoleObj && selectedRoleObj.description && (
              <div className="bg-primary-500/5 border border-primary-500/10 p-3 rounded-2xl flex items-start space-x-2 text-xs text-slate-300">
                <Shield className="h-4 w-4 text-primary-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-white block">{selectedRoleObj.label || selectedRoleObj.role}</span>
                  <span className="text-[11px] text-slate-400">{selectedRoleObj.description}</span>
                </div>
              </div>
            )}

            {/* Grouped Custom Permissions Matrix Checklist */}
            {permissionsGroups.length > 0 && (
              <div className="space-y-3 border-t border-white/5 pt-4">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-xs font-bold text-white block select-none">
                      Granted Permissions Matrix
                    </label>
                    <span className="text-[10px] text-slate-400 block font-mono mt-0.5">
                      Configure custom overrides or inherit role defaults.
                    </span>
                  </div>

                  <div className="flex items-center space-x-3 text-[10px] font-mono">
                    <span className="text-primary-400 font-bold bg-primary-500/10 border border-primary-500/20 px-2 py-0.5 rounded-full">
                      {selectedPermissions.length} Active Rules
                    </span>
                    {selectedPermissions.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedPermissions([])}
                        className="font-bold text-rose-400 hover:underline cursor-pointer"
                      >
                        Clear All
                      </button>
                    )}
                  </div>
                </div>

                <div className="space-y-3.5 max-h-72 overflow-y-auto pr-1">
                  {permissionsGroups.map((group: any) => {
                    const groupLabel = group.label || group.resource;
                    const wildcard = group.wildcard;
                    const actions = Array.isArray(group.permissions) ? group.permissions : [];

                    const isWildcardActive = wildcard && selectedPermissions.includes(wildcard);
                    const isFullRootActive = selectedPermissions.includes('*');

                    const activeCount = actions.filter((p: any) => isPermissionGranted(group, p.key || p.value)).length;
                    const isGroupActive = activeCount > 0 || isWildcardActive || isFullRootActive;

                    return (
                      <div 
                        key={group.resource} 
                        className={cn(
                          "p-4 rounded-2xl border transition-all space-y-3",
                          isGroupActive 
                            ? "bg-[#0E172E] border-primary-500/30" 
                            : "bg-black/30 border-white/5 opacity-80"
                        )}
                      >
                        <div className="flex items-center justify-between border-b border-white/5 pb-2.5">
                          <div className="flex items-center space-x-2">
                            <span className="text-xs font-bold text-white">{groupLabel}</span>
                            <span className="text-[9px] font-mono font-bold text-slate-400 bg-white/5 px-2 py-0.5 rounded-full">
                              {isWildcardActive || isFullRootActive ? 'All Granted' : `${activeCount}/${actions.length} Granted`}
                            </span>
                          </div>

                          {wildcard && (
                            <label className="flex items-center space-x-1.5 text-[10px] font-mono text-amber-400 cursor-pointer select-none">
                              <input 
                                type="checkbox"
                                checked={isWildcardActive}
                                onChange={() => handleToggleGroupWildcard(group)}
                                className="rounded border-white/10 text-amber-500 bg-black/40"
                              />
                              <span className="font-bold">{wildcard} (All)</span>
                            </label>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-sans">
                          {actions.map((p: any) => {
                            const key = p.key || p.value;
                            const label = p.label || key;
                            const isChecked = isPermissionGranted(group, key);

                            return (
                              <label 
                                key={key} 
                                className={cn(
                                  "flex items-center space-x-2.5 p-2 rounded-xl transition cursor-pointer select-none border",
                                  isChecked 
                                    ? "bg-primary-500/10 border-primary-500/30 text-white" 
                                    : "bg-black/20 border-white/5 text-slate-400 hover:text-white"
                                )}
                              >
                                <input 
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => handleToggleAction(group, key)}
                                  className="rounded border-white/10 text-primary-500 bg-black/40 focus:ring-primary-500"
                                />
                                <div className="flex flex-col">
                                  <span className="text-[11px] font-medium">{label}</span>
                                  <span className="text-[9px] font-mono text-slate-500">{key}</span>
                                </div>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex items-center justify-end space-x-3 pt-3 border-t border-white/5">
              <Button 
                type="button"
                size="small" 
                variant="ghost" 
                onClick={onClose}
                disabled={isUpdating}
              >
                Cancel
              </Button>
              <Button 
                type="submit"
                size="small" 
                isLoading={isUpdating}
              >
                Save Permission Matrix
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
