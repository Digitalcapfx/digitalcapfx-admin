'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { adminService } from '@/services/admin.service';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Hash } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';

function decodeAuditDetails(raw: string | null | undefined, noDetails: string): string {
  if (!raw) return '—';
  try {
    const decoded = typeof window !== 'undefined' ? atob(raw) : Buffer.from(raw, 'base64').toString('utf-8');
    if (decoded === 'null' || !decoded) return noDetails;
    try {
      const parsed = JSON.parse(decoded);
      if (typeof parsed === 'object' && parsed !== null) {
        return Object.entries(parsed)
          .map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : v}`)
          .join(' • ');
      }
      return String(parsed);
    } catch {
      return decoded;
    }
  } catch {
    return raw;
  }
}

const RESOURCES = ['user', 'kyc', 'accounts', 'momo', 'limits', 'staff', 'departments'] as const;
const PAGE_SIZE = 10;

const selectClass =
  'w-full h-[52px] rounded-[12px] bg-black/30 border border-white/10 px-4 text-xs text-white focus:outline-none focus:border-primary-500/80 cursor-pointer font-sans';

type AuditLog = {
  id: string;
  created_at?: string; createdAt?: string; timestamp?: string;
  staff_name?: string; staffName?: string; staff_email?: string; staffEmail?: string; actor?: string;
  action?: string; resource?: string; resource_id?: string; resourceId?: string;
  details?: string | null; ip_address?: string; ipAddress?: string;
};

type StaffOption = { id: string; label: string };

function staffOptions(data: unknown): StaffOption[] {
  const root = (data as { data?: unknown } | undefined)?.data ?? data;
  const list = Array.isArray(root) ? root : (root as { staff?: unknown[] } | undefined)?.staff ?? [];
  return (list as Record<string, unknown>[])
    .map((s) => ({
      id: String(s.id ?? s.userId ?? s.user_id ?? ''),
      label: String(s.email ?? s.name ?? s.id ?? ''),
    }))
    .filter((s) => s.id);
}

export default function AuditTab() {
  const { t, intlLocale } = useI18n();
  const a = t.audit;
  // Filters: the backend only understands staff_id, resource and resource_id.
  const [staffId, setStaffId] = useState('');
  const [resource, setResource] = useState('');
  const [resourceId, setResourceId] = useState('');
  const [auditPage, setAuditPage] = useState(1);
  const trimmedResourceId = resourceId.trim();
  const hasFilters = Boolean(staffId || resource || trimmedResourceId);

  const staffQuery = useQuery({
    queryKey: ['adminStaff'],
    queryFn: () => adminService.getStaff(),
  });
  const staff = staffOptions(staffQuery.data);

  const auditLogsQuery = useQuery({
    queryKey: ['adminAuditLogs', staffId, resource, trimmedResourceId, auditPage],
    queryFn: () => adminService.getAuditLogs({
      staffId: staffId || undefined,
      resource: resource || undefined,
      resourceId: trimmedResourceId || undefined,
      page: auditPage,
      limit: PAGE_SIZE,
    }),
  });

  const auditResponse = auditLogsQuery.data?.data || auditLogsQuery.data || {};
  const auditLogsList = Array.isArray(auditResponse.logs) 
    ? auditResponse.logs 
    : Array.isArray(auditResponse) 
    ? auditResponse 
    : [];
  const totalLogs = auditResponse.total !== undefined ? auditResponse.total : auditLogsList.length;

  const clearFilters = () => {
    setStaffId('');
    setResource('');
    setResourceId('');
    setAuditPage(1);
  };

  return (
    <div className="space-y-6 text-left font-sans select-none">
      <div className="border-b border-white/5 pb-3">
        <h3 className="font-bold text-base text-white">{a.title}</h3>
        <p className="text-xs text-slate-400">{a.subtitle}</p>
      </div>

      {/* Filter inputs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
        <div className="space-y-1.5 text-left">
          <label htmlFor="audit-staff" className="text-xs font-semibold text-slate-400 block tracking-wide select-none">{a.actor}</label>
          <select
            id="audit-staff"
            value={staffId}
            onChange={(e) => { setStaffId(e.target.value); setAuditPage(1); }}
            className={selectClass}
          >
            <option value="">{a.allStaff}</option>
            {staff.map((s) => (
              <option key={s.id} value={s.id}>{s.label}</option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5 text-left">
          <label htmlFor="audit-resource" className="text-xs font-semibold text-slate-400 block tracking-wide select-none">{a.resource}</label>
          <select
            id="audit-resource"
            value={resource}
            onChange={(e) => { setResource(e.target.value); setAuditPage(1); }}
            className={selectClass}
          >
            <option value="">{a.allResources}</option>
            {RESOURCES.map((r) => (
              <option key={r} value={r}>{a.resources[r] ?? r}</option>
            ))}
          </select>
        </div>
        <Input 
          label={a.resourceId} 
          placeholder={a.resourceIdPlaceholder} 
          value={resourceId}
          onChange={(e) => { setResourceId(e.target.value); setAuditPage(1); }}
          leftIcon={<Hash className="h-4 w-4" />}
        />
      </div>
      {hasFilters && (
        <div className="flex justify-end -mt-2">
          <Button size="small" variant="ghost" onClick={clearFilters}>
            {a.clear}
          </Button>
        </div>
      )}

      {/* Table */}
      <div className="bg-[#0C1224] border border-white/5 rounded-3xl overflow-hidden shadow-xl">
        {auditLogsQuery.isLoading ? (
          <div className="py-24 text-center text-slate-500 animate-pulse text-xs font-mono">{a.loading}</div>
        ) : auditLogsList.length === 0 ? (
          <div className="py-24 text-center text-slate-500 text-xs">{a.empty}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-white/5 bg-white/[0.01] text-slate-400 uppercase font-bold text-[9px] tracking-wider select-none font-mono">
                  <th className="px-6 py-4">{a.time}</th>
                  <th className="px-6 py-4">{a.actorCol}</th>
                  <th className="px-6 py-4">{a.action}</th>
                  <th className="px-6 py-4">{a.payload}</th>
                  <th className="px-6 py-4">{a.ip}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.03]">
                {(auditLogsList as AuditLog[]).map((log) => {
                  const createdAt = log.created_at || log.createdAt || log.timestamp;
                  // The axios layer camelCases responses; keep reading both spellings.
                  const staffEmail = log.staffEmail || log.staff_email;
                  const targetId = log.resourceId || log.resource_id;
                  const actorName = log.staff_name || log.staffName || staffEmail || log.actor || a.owner;
                  const actionStr = log.action || 'system.event';
                  const resourceStr = log.resource ? `${log.resource}${targetId ? ` #${targetId.slice(0, 8)}` : ''}` : '';
                  const decodedDetails = decodeAuditDetails(log.details, a.noDetails);

                  return (
                    <tr key={log.id} className="hover:bg-white/[0.01] transition-colors">
                      <td className="px-6 py-4 font-mono text-slate-400 whitespace-nowrap text-[11px]">
                        {createdAt ? new Date(createdAt).toLocaleString(intlLocale) : '—'}
                      </td>
                      <td className="px-6 py-4">
                        <span className="font-bold text-primary-400 block text-xs">{actorName}</span>
                        {staffEmail && <span className="text-[10px] text-slate-500 font-mono block">{staffEmail}</span>}
                      </td>
                      <td className="px-6 py-4">
                        <span className="font-mono font-bold text-white block uppercase text-[11px]">
                          {actionStr}
                        </span>
                        {resourceStr && (
                          <span className="text-[10px] text-slate-400 font-mono block">
                            {a.target(resourceStr)}
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-slate-300 max-w-md font-mono text-[11px] leading-relaxed">
                        <div className="bg-black/30 p-2.5 rounded-xl border border-white/5 break-words">
                          {decodedDetails}
                        </div>
                      </td>
                      <td className="px-6 py-4 font-mono text-slate-400 text-[10.5px]">
                        {log.ip_address || log.ipAddress || a.internal}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between text-xs px-2 select-none">
        <span className="text-slate-500 font-mono">
          {a.pageInfo(auditPage, auditLogsList.length, totalLogs)}
        </span>
        <div className="flex space-x-2">
          <Button 
            size="small" 
            variant="ghost" 
            disabled={auditPage <= 1}
            onClick={() => setAuditPage(auditPage - 1)}
          >
            {t.common.previous}
          </Button>
          <Button 
            size="small" 
            variant="ghost"
            disabled={auditPage * PAGE_SIZE >= totalLogs || auditLogsList.length < PAGE_SIZE}
            onClick={() => setAuditPage(auditPage + 1)}
          >
            {t.common.next}
          </Button>
        </div>
      </div>
    </div>
  );
}

