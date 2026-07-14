'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { adminService } from '@/services/admin.service';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Search, Users, Database } from 'lucide-react';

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

  return (
    <div className="space-y-6">
      <div className="border-b border-white/5 pb-3">
        <h3 className="font-bold text-base text-white">Immutable Compliance Audit log monitor</h3>
        <p className="text-xs text-slate-400">Stream records of KYC decisions, manual rate settings, and tier modifications</p>
      </div>

      {/* Filter inputs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
        <Input 
          label="Search audits detail text" 
          placeholder="Enter search keywords..." 
          value={auditSearch}
          onChange={(e) => { setAuditSearch(e.target.value); setAuditPage(1); }}
          leftIcon={<Search className="h-4 w-4" />}
        />
        <Input 
          label="Filter by Staff Actor" 
          placeholder="Enter actor email or node ID..." 
          value={auditActor}
          onChange={(e) => { setAuditActor(e.target.value); setAuditPage(1); }}
          leftIcon={<Users className="h-4 w-4" />}
        />
        <Input 
          label="Filter by Resource Type" 
          placeholder="e.g. kyc, limits, user..." 
          value={auditResourceType}
          onChange={(e) => { setAuditResourceType(e.target.value); setAuditPage(1); }}
          leftIcon={<Database className="h-4 w-4" />}
        />
      </div>

      {/* Table */}
      <div className="bg-[#0C1224] border border-white/5 rounded-3xl overflow-hidden shadow-xl">
        {auditLogsQuery.isLoading ? (
          <div className="py-24 text-center text-slate-500 animate-pulse text-xs">Loading audit registers...</div>
        ) : (() => {
          const auditResponse = auditLogsQuery.data?.data || {};
          const auditLogsList = auditResponse.logs || [];
          
          if (!auditLogsQuery.data?.success || !Array.isArray(auditLogsList) || auditLogsList.length === 0) {
            return <div className="py-24 text-center text-slate-500 text-xs">No audit logs matching keyword filters.</div>;
          }

          return (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-white/5 bg-white/[0.01] text-slate-450 uppercase font-bold text-[9px] tracking-wider select-none">
                    <th className="px-6 py-4">Time</th>
                    <th className="px-6 py-4">Actor</th>
                    <th className="px-6 py-4">Action</th>
                    <th className="px-6 py-4">Description Details</th>
                    <th className="px-6 py-4">Node status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.03]">
                  {auditLogsList.map((log: any) => (
                    <tr key={log.id} className="hover:bg-white/[0.01] transition-colors">
                      <td className="px-6 py-4 font-mono text-slate-400 whitespace-nowrap">{new Date(log.timestamp || log.createdAt).toLocaleString()}</td>
                      <td className="px-6 py-4 font-bold text-primary-400">{log.actor}</td>
                      <td className="px-6 py-4 font-semibold text-white capitalize">{log.action?.replace(/_/g, ' ')}</td>
                      <td className="px-6 py-4 text-slate-350 max-w-sm break-words">{log.details}</td>
                      <td className="px-6 py-4">
                        <Badge variant={log.status === 'CRITICAL' ? 'rejected' : log.status === 'WARNING' ? 'processing' : 'verified'}>
                          {log.status || 'SUCCESS'}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        })()}
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between text-xs px-2 select-none">
        <span className="text-slate-500 font-mono">Page {auditPage}</span>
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
            disabled={!auditLogsQuery.data?.data || auditLogsQuery.data.data.length < 10}
            onClick={() => setAuditPage(auditPage + 1)}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
