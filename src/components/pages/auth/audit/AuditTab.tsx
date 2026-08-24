'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { adminService } from '@/services/admin.service';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Search, Users, Database, ShieldCheck, Terminal } from 'lucide-react';

function decodeAuditDetails(raw?: string | null): string {
  if (!raw) return '—';
  try {
    const decoded = typeof window !== 'undefined' ? atob(raw) : Buffer.from(raw, 'base64').toString('utf-8');
    if (decoded === 'null' || !decoded) return 'No additional details';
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

export default function AuditTab() {
  // Search & filter states
  const [auditSearch, setAuditSearch] = useState('');
  const [auditActor, setAuditActor] = useState('');
  const [auditResourceType, setAuditResourceType] = useState('');
  const [auditPage, setAuditPage] = useState(1);

  // Queries
  const auditLogsQuery = useQuery({
    queryKey: ['adminAuditLogs', auditSearch, auditActor, auditResourceType, auditPage],
    queryFn: () => adminService.getAuditLogs({
      search: auditSearch,
      actor: auditActor || undefined,
      resourceType: auditResourceType || undefined,
      page: auditPage,
      limit: 10
    }),
  });

  const auditResponse = auditLogsQuery.data?.data || auditLogsQuery.data || {};
  const auditLogsList = Array.isArray(auditResponse.logs) 
    ? auditResponse.logs 
    : Array.isArray(auditResponse) 
    ? auditResponse 
    : [];
  const totalLogs = auditResponse.total !== undefined ? auditResponse.total : auditLogsList.length;

  return (
    <div className="space-y-6 text-left font-sans select-none">
      <div className="border-b border-white/5 pb-3">
        <h3 className="font-bold text-base text-white">Immutable Compliance Audit Log Monitor</h3>
        <p className="text-xs text-slate-400">Stream records of KYC decisions, manual rate settings, ledger adjustments, and tier modifications</p>
      </div>

      {/* Filter inputs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
        <Input 
          label="Search Audits Detail Text" 
          placeholder="Enter search keywords..." 
          value={auditSearch}
          onChange={(e) => { setAuditSearch(e.target.value); setAuditPage(1); }}
          leftIcon={<Search className="h-4 w-4" />}
        />
        <Input 
          label="Filter by Staff Actor" 
          placeholder="Enter actor email or staff name..." 
          value={auditActor}
          onChange={(e) => { setAuditActor(e.target.value); setAuditPage(1); }}
          leftIcon={<Users className="h-4 w-4" />}
        />
        <Input 
          label="Filter by Resource Type" 
          placeholder="e.g. user, accounts, momo, limits..." 
          value={auditResourceType}
          onChange={(e) => { setAuditResourceType(e.target.value); setAuditPage(1); }}
          leftIcon={<Database className="h-4 w-4" />}
        />
      </div>

      {/* Table */}
      <div className="bg-[#0C1224] border border-white/5 rounded-3xl overflow-hidden shadow-xl">
        {auditLogsQuery.isLoading ? (
          <div className="py-24 text-center text-slate-500 animate-pulse text-xs font-mono">Loading audit registers...</div>
        ) : auditLogsList.length === 0 ? (
          <div className="py-24 text-center text-slate-500 text-xs">No audit logs matching keyword filters.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-white/5 bg-white/[0.01] text-slate-400 uppercase font-bold text-[9px] tracking-wider select-none font-mono">
                  <th className="px-6 py-4">Time</th>
                  <th className="px-6 py-4">Actor</th>
                  <th className="px-6 py-4">Action & Resource</th>
                  <th className="px-6 py-4">Audit Payload Rationale</th>
                  <th className="px-6 py-4">IP Address</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.03]">
                {auditLogsList.map((log: any) => {
                  const createdAt = log.created_at || log.createdAt || log.timestamp;
                  const actorName = log.staff_name || log.staffName || log.staff_email || log.actor || 'Platform Owner';
                  const actionStr = log.action || 'system.event';
                  const resourceStr = log.resource ? `${log.resource}${log.resource_id ? ` #${log.resource_id.slice(0, 8)}` : ''}` : '';
                  const decodedDetails = decodeAuditDetails(log.details);

                  return (
                    <tr key={log.id} className="hover:bg-white/[0.01] transition-colors">
                      <td className="px-6 py-4 font-mono text-slate-400 whitespace-nowrap text-[11px]">
                        {createdAt ? new Date(createdAt).toLocaleString() : '—'}
                      </td>
                      <td className="px-6 py-4">
                        <span className="font-bold text-primary-400 block text-xs">{actorName}</span>
                        {log.staff_email && <span className="text-[10px] text-slate-500 font-mono block">{log.staff_email}</span>}
                      </td>
                      <td className="px-6 py-4">
                        <span className="font-mono font-bold text-white block uppercase text-[11px]">
                          {actionStr}
                        </span>
                        {resourceStr && (
                          <span className="text-[10px] text-slate-400 font-mono block">
                            Target: {resourceStr}
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-slate-300 max-w-md font-mono text-[11px] leading-relaxed">
                        <div className="bg-black/30 p-2.5 rounded-xl border border-white/5 break-words">
                          {decodedDetails}
                        </div>
                      </td>
                      <td className="px-6 py-4 font-mono text-slate-400 text-[10.5px]">
                        {log.ip_address || log.ipAddress || 'Internal'}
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
          Page {auditPage} ({auditLogsList.length} of {totalLogs} events)
        </span>
        <div className="flex space-x-2">
          <Button 
            size="small" 
            variant="ghost" 
            disabled={auditPage <= 1}
            onClick={() => setAuditPage(auditPage - 1)}
          >
            Previous
          </Button>
          <Button 
            size="small" 
            variant="ghost"
            disabled={auditLogsList.length < 10}
            onClick={() => setAuditPage(auditPage + 1)}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}

