'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { UserPlus, Shield } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

import { StaffInviteRequest } from '@/services/admin.service';

interface StaffInviteModalProps {
  open: boolean;
  onClose: () => void;
  onInvite: (payload: StaffInviteRequest) => void;
  isInviting: boolean;
  rolesList: any[];
  permissionsGroups: any[];
  departmentsList: any[];
}

export function StaffInviteModal({
  open,
  onClose,
  onInvite,
  isInviting,
  rolesList,
  permissionsGroups,
  departmentsList
}: StaffInviteModalProps) {
  const assignableRoles = rolesList.filter((r) => r.assignable !== false);
  const defaultRole = assignableRoles[0]?.role || assignableRoles[0]?.name || 'operator';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState(defaultRole);
  const [departmentId, setDepartmentId] = useState('');
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);

  // When role changes, pre-populate with default role permissions
  const selectedRoleObj = rolesList.find((r) => (r.role || r.name) === role);

  const handleRoleChange = (newRole: string) => {
    setRole(newRole);
    const rObj = rolesList.find((r) => (r.role || r.name) === newRole);
    if (rObj && Array.isArray(rObj.permissions)) {
      setSelectedPermissions([...rObj.permissions]);
    }
  };

  useEffect(() => {
    if (open) {
      setName('');
      setEmail('');
      setRole(defaultRole);
      setDepartmentId('');
      const rObj = rolesList.find((r) => (r.role || r.name) === defaultRole);
      if (rObj && Array.isArray(rObj.permissions)) {
        setSelectedPermissions([...rObj.permissions]);
      } else {
        setSelectedPermissions([]);
      }
    }
  }, [open, defaultRole, rolesList]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !name.trim()) {
      toast.error('Staff full name is required.');
      return;
    }
    if (!email || !email.trim()) {
      toast.error('Staff email address is required.');
      return;
    }

    const defaultRolePermissions: string[] = Array.isArray(selectedRoleObj?.permissions) ? selectedRoleObj.permissions : [];
    const customPermissions = selectedPermissions.filter((p) => !defaultRolePermissions.includes(p));
    const revokedPermissions = defaultRolePermissions.filter((p) => !selectedPermissions.includes(p));

    onInvite({
      name: name.trim(),
      email: email.trim(),
      role,
      departmentId: departmentId || undefined,
      customPermissions: customPermissions.length > 0 ? customPermissions : undefined,
      revokedPermissions: revokedPermissions.length > 0 ? revokedPermissions : undefined,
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
      // Remove wildcard and all group actions
      setSelectedPermissions(selectedPermissions.filter((p) => p !== wildcard && !actions.includes(p)));
    } else {
      // Add wildcard and all group actions
      const newPerms = new Set([...selectedPermissions, wildcard, ...actions]);
      setSelectedPermissions(Array.from(newPerms));
    }
  };

  const handleToggleAction = (group: any, permKey: string) => {
    const wildcard = group.wildcard;
    const actions = Array.isArray(group.permissions) ? group.permissions.map((p: any) => p.key || p.value) : [];

    let updated: string[];

    if (selectedPermissions.includes(permKey)) {
      // Uncheck action -> also uncheck wildcard
      updated = selectedPermissions.filter((p) => p !== permKey && p !== wildcard && p !== '*');
    } else {
      // Check action
      updated = [...selectedPermissions, permKey];
      // If all group actions are now checked, also check wildcard
      const allChecked = actions.every((a: string) => updated.includes(a));
      if (allChecked && wildcard && !updated.includes(wildcard)) {
        updated.push(wildcard);
      }
    }

    setSelectedPermissions(updated);
  };

  return (
    <Dialog open={open} onOpenChange={(val) => { if (!val && !isInviting) onClose(); }}>
      <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto scrollbar-thin p-6 gap-5 select-none text-left font-sans z-[200]">
        <DialogHeader className="border-b border-white/5 pb-3">
          <DialogTitle className="text-base font-bold text-white flex items-center space-x-2">
            <UserPlus className="h-5 w-5 text-primary-400" />
            <span>Invite New Staff Member</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-400">
            Dispatch an invitation email and configure role-based access privileges.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
            <Input 
              label="Staff Full Name" 
              placeholder="e.g. Alice Dupont" 
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />

            <Input 
              label="Staff Email Address" 
              placeholder="e.g. employee@digitalcapfx.com" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              required
            />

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
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value)}
                className="w-full h-[52px] rounded-[12px] bg-black/30 border border-white/10 px-4 text-xs text-white focus:outline-none focus:border-primary-500/80 cursor-pointer font-sans"
              >
                <option value="">No Department</option>
                {departmentsList.map((d: any) => (
                  <option key={d.id || d.name} value={d.id || d.name}>{d.name}</option>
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
                    Pre-populated from role. Customize individual privileges below.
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
              disabled={isInviting}
            >
              Cancel
            </Button>
            <Button 
              type="submit"
              size="small" 
              isLoading={isInviting}
            >
              Dispatch Invite
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
