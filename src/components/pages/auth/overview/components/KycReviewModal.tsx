'use client';

import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '@/components/ui/Button';
import { FilePreviewDialog } from '@/components/ui/FilePreviewDialog';
import { Shield, Loader2, FileText, Building2, Eye, ShieldAlert } from 'lucide-react';
import { cn } from '@/lib/utils';

interface KycReviewModalProps {
  selectedUserId: string | null;
  detailData: any;
  selectedUserFromList: any;
  isLoading: boolean;
  onClose: () => void;
  onApprove: (userId: string) => void;
  onReject: (payload: { id: string; reason: string }) => void;
  isApprovePending: boolean;
  isRejectPending: boolean;
}

export function KycReviewModal({
  selectedUserId,
  detailData,
  selectedUserFromList,
  isLoading,
  onClose,
  onApprove,
  onReject,
  isApprovePending,
  isRejectPending
}: KycReviewModalProps) {
  const [detailTab, setDetailTab] = useState<'intake' | 'company' | 'documents'>('intake');
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  // File Preview State
  const [previewUrl, setPreviewUrl] = useState('');
  const [previewName, setPreviewName] = useState('');
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  if (!selectedUserId || typeof window === 'undefined') return null;

  const rawAccountType = detailData?.accountType || detailData?.account_type || selectedUserFromList?.accountType || selectedUserFromList?.account_type;
  const hasAccountType = Boolean(rawAccountType && String(rawAccountType).trim());
  const isBiz = hasAccountType && String(rawAccountType).toLowerCase() === 'business';

  const intakeObj = detailData?.intake || {};
  const bizProfile = detailData?.businessProfile || detailData?.business_profile || selectedUserFromList?.businessProfile || selectedUserFromList?.business_profile || {};

  // Extract available fields only
  const legalFirstName = intakeObj.legalFirstName || intakeObj.legal_first_name || selectedUserFromList?.firstName || '';
  const legalLastName = intakeObj.legalLastName || intakeObj.legal_last_name || selectedUserFromList?.lastName || '';
  const fullName = [legalFirstName, legalLastName].filter(Boolean).join(' ') || selectedUserFromList?.companyName || null;

  const dob = intakeObj.dateOfBirth || intakeObj.date_of_birth || detailData?.dateOfBirth || detailData?.date_of_birth || null;
  const nationality = intakeObj.nationality || intakeObj.country || null;
  const fullAddress = [intakeObj.addressLine1 || intakeObj.address_line1, intakeObj.addressLine2 || intakeObj.address_line2, intakeObj.city, intakeObj.state, intakeObj.postalCode || intakeObj.postal_code].filter(Boolean).join(', ') || null;
  const occupation = intakeObj.occupation || null;
  const sourceOfFunds = intakeObj.sourceOfFunds || intakeObj.source_of_funds || null;
  const purposeOfAccount = intakeObj.purposeOfAccount || intakeObj.purpose_of_account || null;

  const contactEmail = intakeObj.contactEmail || intakeObj.contact_email || intakeObj.email || selectedUserFromList?.email || null;
  const contactPhone = intakeObj.contactPhone || intakeObj.contact_phone || intakeObj.phone || intakeObj.phoneNumber || selectedUserFromList?.phone || null;

  const isImporter = intakeObj.isImporter !== undefined ? intakeObj.isImporter : intakeObj.is_importer;
  const counterpartiesList = intakeObj.counterparties || intakeObj.top3Counterparties || intakeObj.top_3_counterparties || [];

  const companyLegalName = bizProfile.companyLegalName || bizProfile.company_legal_name || bizProfile.legalName || selectedUserFromList?.companyName || null;
  const companyRegistrationNo = bizProfile.companyRegistrationNo || bizProfile.company_registration_no || bizProfile.registrationNumber || null;
  const countryOfIncorporation = bizProfile.countryOfIncorporation || bizProfile.country_of_incorporation || bizProfile.country || null;
  const industry = bizProfile.industry || bizProfile.businessType || null;
  const annualRevenue = bizProfile.annualRevenue || bizProfile.annual_revenue || null;
  const businessWebsite = bizProfile.businessWebsite || bizProfile.business_website || null;

  let docList: any[] = [];
  if (detailData && Array.isArray(detailData.documents) && detailData.documents.length > 0) {
    docList = detailData.documents;
  } else if (selectedUserFromList && Array.isArray(selectedUserFromList.documents) && selectedUserFromList.documents.length > 0) {
    docList = selectedUserFromList.documents;
  } else if (selectedUserFromList?.idDocumentUrl) {
    docList = [{ id: '1', doc_type: 'id_document', doc_url: selectedUserFromList.idDocumentUrl, status: 'pending' }];
  }

  // Filter available intake fields so empty/N/A values are not rendered
  const availableIntakeFields = [
    { label: 'Full Name', value: fullName },
    { label: 'Date of Birth', value: dob },
    { label: 'Nationality / Country', value: nationality },
    { label: 'Registered Address', value: fullAddress },
    { label: 'Role / Occupation', value: occupation },
    { label: 'Source of Funds', value: sourceOfFunds },
    { label: 'Purpose of Account', value: purposeOfAccount },
    { label: 'Contact Email', value: contactEmail },
    { label: 'Contact Phone', value: contactPhone },
    { label: 'Importer Status', value: isImporter !== undefined ? (isImporter ? 'Yes (Importer)' : 'No') : null },
  ].filter(f => Boolean(f.value && typeof f.value === 'string' && f.value.trim() && f.value.toUpperCase() !== 'N/A' && f.value !== 'Not submitted'));

  // Filter available company profile fields
  const availableBizFields = [
    { label: 'Legal Business Name', value: companyLegalName, highlight: true },
    { label: 'Registration Number', value: companyRegistrationNo, fontMono: true },
    { label: 'Country of Incorporation', value: countryOfIncorporation },
    { label: 'Industry', value: industry },
    { label: 'Annual Revenue', value: annualRevenue },
    { label: 'Business Website', value: businessWebsite },
  ].filter(f => Boolean(f.value && typeof f.value === 'string' && f.value.trim() && f.value.toUpperCase() !== 'N/A'));

  return createPortal(
    <>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-6 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
        <div className="w-full max-w-4xl max-h-[90vh] bg-[#0C1224] border border-white/10 rounded-3xl shadow-2xl flex flex-col overflow-hidden text-left">
          {/* Header */}
          <div className="p-6 border-b border-white/5 flex items-center justify-between bg-black/20">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-primary-500/10 border border-primary-500/20 flex items-center justify-center text-primary-400">
                <Shield className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h4 className="font-bold text-base text-white">KYC / KYB Customer Verification File</h4>
                  {hasAccountType && (
                    <span className={cn(
                      "text-[9px] font-extrabold uppercase px-2.5 py-0.5 rounded-full border font-mono tracking-wider",
                      isBiz ? "bg-cyan-500/10 border-cyan-500/20 text-cyan-400" : "bg-primary-500/10 border-primary-500/20 text-primary-400"
                    )}>
                      {isBiz ? 'BUSINESS KYB' : 'INDIVIDUAL KYC'}
                    </span>
                  )}
                </div>
                <span className="text-[10px] text-slate-500 font-mono block">User ID: {selectedUserId}</span>
              </div>
            </div>

            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white text-xs font-bold bg-white/5 hover:bg-white/10 px-3 py-1.5 rounded-xl border border-white/5 transition cursor-pointer"
            >
              Close ✕
            </button>
          </div>

          {/* Content */}
          {isLoading ? (
            <div className="p-12 text-center space-y-3">
              <Loader2 className="h-8 w-8 text-primary-400 animate-spin mx-auto" />
              <span className="text-xs text-slate-400 block font-semibold">Loading verification details...</span>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Tab Navigation */}
              <div className="flex items-center space-x-2 border-b border-white/5 pb-2">
                <button
                  onClick={() => setDetailTab('intake')}
                  className={cn(
                    "px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-2 cursor-pointer",
                    detailTab === 'intake' ? "bg-primary-500 text-white" : "bg-white/5 text-slate-400 hover:text-white"
                  )}
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>Intake Fields ({availableIntakeFields.length})</span>
                </button>

                {isBiz && (
                  <button
                    onClick={() => setDetailTab('company')}
                    className={cn(
                      "px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-2 cursor-pointer",
                      detailTab === 'company' ? "bg-cyan-500 text-white" : "bg-white/5 text-slate-400 hover:text-white"
                    )}
                  >
                    <Building2 className="h-3.5 w-3.5" />
                    <span>Company Profile ({availableBizFields.length})</span>
                  </button>
                )}

                <button
                  onClick={() => setDetailTab('documents')}
                  className={cn(
                    "px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-2 cursor-pointer",
                    detailTab === 'documents' ? "bg-primary-500 text-white" : "bg-white/5 text-slate-400 hover:text-white"
                  )}
                >
                  <Shield className="h-3.5 w-3.5" />
                  <span>Uploaded Documents ({docList.length})</span>
                </button>
              </div>

              {/* Tab 1: Intake Fields (Only Available Information) */}
              {detailTab === 'intake' && (
                <div className="space-y-4 animate-in fade-in duration-200">
                  {availableIntakeFields.length === 0 ? (
                    <div className="bg-black/30 border border-white/5 rounded-2xl p-8 text-center text-xs text-slate-500">
                      No intake form fields submitted.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      {availableIntakeFields.map((f, idx) => (
                        <div key={idx} className="bg-black/30 border border-white/5 p-4 rounded-2xl space-y-1">
                          <span className="text-[10px] text-slate-500 font-bold uppercase block font-mono">{f.label}</span>
                          <span className="font-semibold text-white">{f.value}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Counterparties list */}
                  {Array.isArray(counterpartiesList) && counterpartiesList.length > 0 && (
                    <div className="bg-black/30 border border-white/5 p-4 rounded-2xl space-y-3">
                      <span className="text-[10px] font-extrabold text-slate-400 uppercase font-mono block">Top Trading Counterparties</span>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {counterpartiesList.map((cp: any, idx: number) => {
                          const cpDetails = [cp.country, cp.relationship, cp.purpose].filter(Boolean);
                          if (cpDetails.length === 0) return null;
                          return (
                            <div key={idx} className="bg-white/5 p-3 rounded-xl text-xs space-y-1">
                              <span className="text-[9px] text-slate-500 font-mono block font-bold"># {idx + 1}</span>
                              <span className="font-bold text-white block">{cp.country || 'Counterparty'}</span>
                              <span className="text-[11px] text-slate-400 block">{cpDetails.join(' • ')}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Tab 2: Company Profile (Only Available Information) */}
              {detailTab === 'company' && (
                <div className="animate-in fade-in duration-200">
                  {availableBizFields.length === 0 ? (
                    <div className="bg-black/30 border border-white/5 rounded-2xl p-8 text-center text-xs text-slate-500">
                      No business profile details available.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      {availableBizFields.map((f, idx) => (
                        <div key={idx} className="bg-black/30 border border-white/5 p-4 rounded-2xl space-y-1">
                          <span className="text-[10px] text-slate-500 font-bold uppercase block font-mono">{f.label}</span>
                          <span className={cn(
                            "font-semibold text-white",
                            f.highlight && "text-sm font-bold",
                            f.fontMono && "font-mono font-bold"
                          )}>
                            {f.value}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Tab 3: Uploaded Documents */}
              {detailTab === 'documents' && (
                <div className="space-y-3 animate-in fade-in duration-200">
                  {docList.length === 0 ? (
                    <div className="bg-black/30 border border-white/5 rounded-2xl p-8 text-center text-xs text-slate-500">
                      No uploaded compliance documents found for this user.
                    </div>
                  ) : (
                    docList.map((doc: any, index: number) => {
                      const url = doc.docUrl || doc.doc_url || doc.url || doc.fileUrl || doc.file_url || '';
                      const docType = doc.docType || doc.doc_type || doc.type || 'compliance_document';
                      const docTypeLabel = String(docType).toUpperCase().replace(/_/g, ' ');

                      return (
                        <div key={doc.id || index} className="flex items-center justify-between bg-black/30 border border-white/5 p-4 rounded-2xl">
                          <div className="space-y-1 text-left">
                            <span className="font-bold text-white text-xs block">{docTypeLabel}</span>
                            <span className="text-[10px] text-slate-500 font-mono block">Status: {doc.status || 'uploaded'}</span>
                          </div>

                          <div className="flex items-center space-x-2">
                            {url ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setPreviewUrl(url);
                                  setPreviewName(docTypeLabel);
                                  setIsPreviewOpen(true);
                                }}
                                className="px-3.5 py-2 bg-primary-500/10 hover:bg-primary-500/20 border border-primary-500/20 rounded-xl text-xs font-bold text-primary-400 hover:text-primary-300 transition flex items-center space-x-1.5 cursor-pointer"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                <span>Preview Document</span>
                              </button>
                            ) : (
                              <span className="text-xs text-slate-500 font-mono">No URL available</span>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          )}

          {/* Decision Footer */}
          <div className="p-6 border-t border-white/5 bg-black/30 flex justify-end space-x-3">
            <Button
              variant="destructive"
              onClick={() => setRejectingId(selectedUserId)}
              className="text-xs font-bold rounded-xl h-11 px-6"
            >
              Reject KYC
            </Button>
            <Button
              onClick={() => onApprove(selectedUserId)}
              isLoading={isApprovePending}
              className="text-xs font-bold rounded-xl h-11 px-8"
            >
              Approve KYC
            </Button>
          </div>
        </div>
      </div>

      {/* QUICK REJECTION REASON MODAL */}
      {rejectingId && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-6 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-[#0C1224] border border-white/10 rounded-3xl p-6 shadow-2xl space-y-4 text-left select-none">
            <div className="flex items-center space-x-2 text-rose-400">
              <ShieldAlert className="h-5 w-5" />
              <h4 className="font-bold text-sm uppercase tracking-wider">Specify KYC Rejection Reason</h4>
            </div>

            <textarea 
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="e.g. Identity passport scan is unreadable..."
              rows={4}
              className="w-full bg-black/40 border border-white/10 rounded-2xl p-4 text-xs text-white focus:outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500 placeholder-slate-500 font-sans"
            />

            <div className="flex justify-end space-x-3 pt-2">
              <Button size="small" variant="ghost" onClick={() => { setRejectingId(null); setRejectionReason(''); }}>
                Cancel
              </Button>
              <Button 
                size="small" 
                variant="destructive"
                disabled={!rejectionReason.trim()}
                isLoading={isRejectPending}
                onClick={() => {
                  onReject({ id: rejectingId, reason: rejectionReason });
                  setRejectingId(null);
                  setRejectionReason('');
                }}
              >
                Confirm Rejection
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* File Preview Modal */}
      <FilePreviewDialog
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        url={previewUrl}
        fileName={previewName}
      />
    </>,
    document.body
  );
}
