'use client';

import React, { useState } from 'react';
import { Shield, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useT } from '@/i18n/I18nProvider';

interface RolesMatrixSectionProps {
  rolesList: any[];
  permissionsGroups: any[];
  isLoading: boolean;
}

export function RolesMatrixSection({
  rolesList,
  permissionsGroups,
  isLoading
}: RolesMatrixSectionProps) {
  const { matrix: m, form } = useT().staff;
  const t_activeRules = form.activeRules;
  const [selectedRoleKey, setSelectedRoleKey] = useState<string | null>(rolesList[0]?.role || rolesList[0]?.name || null);

  if (isLoading) {
    return (
      <div className="bg-[#0C1224] border border-white/5 rounded-3xl p-12 text-center text-xs text-slate-400 animate-pulse font-sans">
        {m.loading}
      </div>
    );
  }

  const selectedRoleObj = rolesList.find((r) => (r.role || r.name) === selectedRoleKey) || rolesList[0];
  const activePermissions = Array.isArray(selectedRoleObj?.permissions) ? selectedRoleObj.permissions : [];

  const isRolePermissionGranted = (group: any, permKey: string) => {
    if (activePermissions.includes('*')) return true;
    if (group.wildcard && activePermissions.includes(group.wildcard)) return true;
    return activePermissions.includes(permKey);
  };

  return (
    <div className="space-y-6 text-left font-sans">
      {/* Roles Cards Row */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="font-bold text-sm text-white flex items-center space-x-2">
              <Shield className="h-4 w-4 text-primary-400" />
              <span>{m.roles(rolesList.length)}</span>
            </h4>
            <p className="text-xs text-slate-400 mt-0.5">
              {m.rolesHint}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {rolesList.map((roleObj: any) => {
            const roleKey = roleObj.role || roleObj.name || roleObj.id;
            const label = roleObj.label || roleKey;
            const description = roleObj.description || '';
            const permissions = Array.isArray(roleObj.permissions) ? roleObj.permissions : [];
            const assignable = roleObj.assignable !== undefined ? roleObj.assignable : true;
            const isSelected = selectedRoleKey === roleKey;

            return (
              <div 
                key={roleKey} 
                onClick={() => setSelectedRoleKey(roleKey)}
                className={cn(
                  "border rounded-3xl p-4 shadow-xl space-y-3 cursor-pointer transition flex flex-col justify-between select-none",
                  isSelected 
                    ? "bg-[#0E172E] border-primary-500/60 ring-2 ring-primary-500/20" 
                    : "bg-[#0C1224] border-white/5 hover:border-white/10"
                )}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-sm text-white flex items-center space-x-1.5">
                        <span>{label}</span>
                        {isSelected && <CheckCircle2 className="h-4 w-4 text-primary-400 shrink-0" />}
                      </h4>
                      <span className="text-[9px] text-slate-500 font-mono tracking-wider block mt-0.5 uppercase font-bold">
                        {m.key(roleKey)}
                      </span>
                    </div>

                    <span className={cn(
                      "text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full border font-mono tracking-wider shrink-0",
                      assignable ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" : "bg-rose-500/10 border-rose-500/20 text-rose-400"
                    )}>
                      {assignable ? m.assignable : m.systemRoot}
                    </span>
                  </div>

                  {description && (
                    <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">
                      {description}
                    </p>
                  )}
                </div>

                <div className="pt-2 border-t border-white/5 flex items-center justify-between text-[10px] text-slate-400 font-mono">
                  <span>{m.grantedRules(permissions.length)}</span>
                  <span className="text-primary-400 font-bold hover:underline">{m.inspect}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Permission Matrix Catalogue */}
      {selectedRoleObj && (
        <div className="space-y-4 pt-4 border-t border-white/5">
          <div className="flex items-center justify-between bg-primary-500/5 border border-primary-500/20 p-4 rounded-2xl">
            <div className="flex items-center space-x-3">
              <Shield className="h-6 w-6 text-primary-400 shrink-0" />
              <div>
                <h4 className="font-bold text-sm text-white">
                  {m.matrixOf} <span className="text-primary-300">{selectedRoleObj.label || selectedRoleObj.role}</span>
                </h4>
                <p className="text-xs text-slate-400 mt-0.5">
                  {selectedRoleObj.description}
                </p>
              </div>
            </div>

            <span className="text-xs font-mono font-bold text-primary-400 bg-primary-500/10 border border-primary-500/20 px-3 py-1 rounded-full shrink-0">
              {t_activeRules(activePermissions.length)}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {permissionsGroups.map((group: any, gIdx: number) => {
              const resource = group.resource || group.name || `res_${gIdx}`;
              const groupLabel = group.label || resource;
              const description = group.description || '';
              const wildcard = group.wildcard || `${resource}:*`;
              const permissions = Array.isArray(group.permissions) ? group.permissions : [];

              const isWildcardGranted = activePermissions.includes(wildcard) || activePermissions.includes('*');
              const grantedCount = permissions.filter((p: any) => isRolePermissionGranted(group, p.key || p.value)).length;
              const isGroupGranted = grantedCount > 0 || isWildcardGranted;

              return (
                <div 
                  key={resource} 
                  className={cn(
                    "border rounded-3xl p-5 shadow-xl space-y-4 text-left transition",
                    isGroupGranted 
                      ? "bg-[#0C1224] border-white/10" 
                      : "bg-[#090D1A] border-white/5 opacity-60"
                  )}
                >
                  <div className="border-b border-white/5 pb-3">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-sm text-white">{groupLabel}</h4>
                      <span className={cn(
                        "text-[9px] font-extrabold px-2.5 py-0.5 rounded-full border font-mono uppercase",
                        isWildcardGranted 
                          ? "bg-amber-500/10 border-amber-500/20 text-amber-400" 
                          : isGroupGranted 
                          ? "bg-primary-500/10 border-primary-500/20 text-primary-300"
                          : "bg-white/5 border-white/10 text-slate-500"
                      )}>
                        {isWildcardGranted ? m.allGranted : m.grantedCount(grantedCount, permissions.length)}
                      </span>
                    </div>
                    {description && (
                      <p className="text-xs text-slate-400 mt-1">{description}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <div className="space-y-2">
                      {permissions.map((p: any) => {
                        const key = p.key || p.value || p.name;
                        const label = p.label || key;
                        const desc = p.description || '';
                        const isGranted = isRolePermissionGranted(group, key);

                        return (
                          <div 
                            key={key} 
                            className={cn(
                              "border rounded-xl p-3 flex items-start justify-between gap-3 text-xs transition",
                              isGranted 
                                ? "bg-primary-500/10 border-primary-500/30 text-white" 
                                : "bg-black/30 border-white/5 text-slate-500"
                            )}
                          >
                            <div>
                              <div className="flex items-center space-x-2">
                                <span className={cn("font-bold", isGranted ? "text-white" : "text-slate-400")}>{label}</span>
                                <span className="font-mono text-[9px] text-slate-500 bg-white/5 px-1.5 py-0.5 rounded">
                                  {key}
                                </span>
                              </div>
                              {desc && (
                                <p className={cn("text-[11px] mt-0.5", isGranted ? "text-slate-300" : "text-slate-500")}>{desc}</p>
                              )}
                            </div>

                            <span className={cn(
                              "text-[9px] font-bold font-mono px-2 py-0.5 rounded shrink-0 uppercase",
                              isGranted ? "bg-emerald-500/20 text-emerald-300" : "bg-white/5 text-slate-500"
                            )}>
                              {isGranted ? m.granted : m.denied}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
