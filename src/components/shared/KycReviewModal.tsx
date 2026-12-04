'use client';

import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '@/components/ui/Button';
import { FilePreviewDialog } from '@/components/ui/FilePreviewDialog';
import { ConfirmModal } from '@/components/shared/ConfirmModal';
import { Shield, Loader2, FileText, Building2, Eye, ShieldAlert, ExternalLink } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useI18n } from '@/i18n/I18nProvider';

export interface KycReviewModalProps {
  selectedUserId: string | null;
  detailData: any;
  selectedUserFromList: any;
  isLoading: boolean;
  onClose: () => void;
  onApprove: (userId: string) => void;
  onReject: (payload: { id: string; reason: string }) => void;
  onReleaseManualLock?: (userId: string) => void;
  onResetUserKyc?: (userId: string) => void;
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
  onReleaseManualLock,
  onResetUserKyc,
  isApprovePending,
  isRejectPending
}: KycReviewModalProps) {
  const { t, intlLocale } = useI18n();
  const r = t.kyc.review;
  const [detailTab, setDetailTab] = useState<'intake' | 'company' | 'documents'>('intake');
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  // Confirmation Modal State
  const [confirmAction, setConfirmAction] = useState<{
    type: 'approve' | 'release' | 'reset';
    userId: string;
    title: string;
    description: string;
    variant: 'danger' | 'primary' | 'warning' | 'success';
  } | null>(null);

  // File Preview State
  const [previewUrl, setPreviewUrl] = useState('');
  const [previewName, setPreviewName] = useState('');
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  if (!selectedUserId || typeof window === 'undefined') return null;

  const rawAccountType = detailData?.accountType || detailData?.account_type || selectedUserFromList?.accountType || selectedUserFromList?.account_type;
  const hasAccountType = Boolean(rawAccountType && String(rawAccountType).trim());
  const isBiz = hasAccountType && String(rawAccountType).toLowerCase() === 'business';

  const intakeObj = detailData?.intake || detailData?.intakeValues || detailData?.values || {};
  const bizProfile = detailData?.businessProfile || detailData?.business_profile || detailData?.businessProfileValues || selectedUserFromList?.businessProfile || selectedUserFromList?.business_profile || {};
  const docsList = detailData?.documents || detailData?.verification_documents || [];

  // Parse Personal & Representative Intake Attributes
  const legalFirstName = intakeObj.legalFirstName || intakeObj.legal_first_name || selectedUserFromList?.firstName || '';
  const legalLastName = intakeObj.legalLastName || intakeObj.legal_last_name || selectedUserFromList?.lastName || '';
  const fullName = [legalFirstName, legalLastName].filter(Boolean).join(' ') || selectedUserFromList?.companyName || null;

  const dob = intakeObj.dateOfBirth || intakeObj.date_of_birth || detailData?.dateOfBirth || detailData?.date_of_birth || null;
  const nationality = intakeObj.nationality || detailData?.nationality || intakeObj.country || null;
  const bvnTaxId = intakeObj.bvn || intakeObj.taxId || intakeObj.tax_id || intakeObj.ssn || intakeObj.nin || null;
  const occupation = intakeObj.occupation || intakeObj.role || null;

  // Parse Address Attributes
  const addressLine1 = intakeObj.addressLine1 || intakeObj.address_line1 || intakeObj.address || null;
  const addressLine2 = intakeObj.addressLine2 || intakeObj.address_line2 || null;
  const city = intakeObj.city || null;
  const state = intakeObj.state || null;
  const postalCode = intakeObj.postalCode || intakeObj.postal_code || null;
  const country = intakeObj.country || null;

  // Parse Financial Attributes
  const sourceOfFunds = intakeObj.sourceOfFunds || intakeObj.source_of_funds || null;
  const purposeOfAccount = intakeObj.purposeOfAccount || intakeObj.purpose_of_account || null;
  const isImporter = intakeObj.isImporter !== undefined ? intakeObj.isImporter : intakeObj.is_importer;

  // Parse Contact Attributes
  const contactEmail = intakeObj.contactEmail || intakeObj.contact_email || selectedUserFromList?.email || null;
  const contactPhone = intakeObj.contactPhone || intakeObj.contact_phone || selectedUserFromList?.phone || null;

  // Parse Counterparties
  const counterpartiesList: any[] = Array.isArray(intakeObj.counterparties)
    ? intakeObj.counterparties
    : Array.isArray(intakeObj.top3Counterparties)
    ? intakeObj.top3Counterparties
    : Array.isArray(intakeObj.top_3_counterparties)
    ? intakeObj.top_3_counterparties
    : [];

  // Parse Business Profile Attributes
  const companyLegalName = bizProfile.companyLegalName || bizProfile.company_legal_name || bizProfile.companyName || bizProfile.company_name || selectedUserFromList?.companyName || null;
  const companyRegistrationNo = bizProfile.companyRegistrationNo || bizProfile.company_registration_no || bizProfile.registrationNumber || bizProfile.registration_number || null;
  const industry = bizProfile.industry || bizProfile.businessType || bizProfile.business_type || null;
  const countryOfIncorporation = bizProfile.countryOfIncorporation || bizProfile.country_of_incorporation || null;
  const annualRevenue = bizProfile.annualRevenue || bizProfile.annual_revenue || null;
  const businessWebsite = bizProfile.businessWebsite || bizProfile.business_website || null;

  // Helper for document titles
  const formatDocTitle = (raw: string) => {
    if (!raw) return r.docFallback;
    return raw
      .replace(/([-_])/g, ' ')
      .split(' ')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(' ');
  };

  const handleConfirmExecute = () => {
    if (!confirmAction) return;
    if (confirmAction.type === 'approve') {
      onApprove(confirmAction.userId);
    } else if (confirmAction.type === 'release' && onReleaseManualLock) {
      onReleaseManualLock(confirmAction.userId);
    } else if (confirmAction.type === 'reset' && onResetUserKyc) {
      onResetUserKyc(confirmAction.userId);
    }
    setConfirmAction(null);
  };

  const modalContent = (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[100] flex items-center justify-center p-4 font-sans text-left">
      <div className="bg-[#0A0F1D] border border-white/10 rounded-3xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="p-6 border-b border-white/5 flex items-center justify-between bg-black/20">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-primary-500/10 border border-primary-500/20 rounded-2xl text-primary-400">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-base font-bold text-white">{r.title}</h3>
                {hasAccountType && (
                  <span className={cn(
                    "text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full border font-mono tracking-wider",
                    isBiz ? "bg-cyan-500/10 border-cyan-500/20 text-cyan-400" : "bg-primary-500/10 border-primary-500/20 text-primary-400"
                  )}>
                    {isBiz ? r.business : r.individual}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 font-mono mt-0.5">
                {r.userRef(selectedUserId)}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-2 rounded-xl bg-white/5 hover:bg-white/10 transition cursor-pointer"
            aria-label={r.closeLabel}
          >
            ✕
          </button>
        </div>

        {/* Sub-tabs header */}
        <div className="flex items-center space-x-2 px-6 border-b border-white/5 bg-black/40 text-xs">
          <button
            onClick={() => setDetailTab('intake')}
            className={cn(
              "px-4 py-3 font-semibold border-b-2 transition cursor-pointer flex items-center space-x-2",
              detailTab === 'intake' ? "border-primary-500 text-white" : "border-transparent text-slate-400 hover:text-slate-200"
            )}
          >
            <FileText className="h-3.5 w-3.5" />
            <span>{r.tabIntake}</span>
          </button>

          {isBiz && (
            <button
              onClick={() => setDetailTab('company')}
              className={cn(
                "px-4 py-3 font-semibold border-b-2 transition cursor-pointer flex items-center space-x-2",
                detailTab === 'company' ? "border-cyan-500 text-cyan-300" : "border-transparent text-slate-400 hover:text-slate-200"
              )}
            >
              <Building2 className="h-3.5 w-3.5" />
              <span>{r.tabCompany}</span>
            </button>
          )}

          <button
            onClick={() => setDetailTab('documents')}
            className={cn(
              "px-4 py-3 font-semibold border-b-2 transition cursor-pointer flex items-center space-x-2",
              detailTab === 'documents' ? "border-primary-500 text-white" : "border-transparent text-slate-400 hover:text-slate-200"
            )}
          >
            <Eye className="h-3.5 w-3.5" />
            <span>{r.tabFiles(docsList.length)}</span>
          </button>
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {isLoading ? (
            <div className="py-20 text-center text-xs text-slate-400 animate-pulse space-y-2">
              <Loader2 className="h-8 w-8 text-primary-400 animate-spin mx-auto" />
              <span>{r.loading}</span>
            </div>
          ) : (
            <>
              {/* TAB 1: INTAKE DATA */}
              {detailTab === 'intake' && (
                <div className="space-y-6">
                  {/* 1. Personal / Representative Info */}
                  <div className="space-y-2">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block font-mono">{r.personal}</span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs bg-black/30 p-4 rounded-2xl border border-white/5">
                      {fullName && (
                        <div>
                          <span className="text-[9px] text-slate-500 font-bold uppercase block font-mono">{r.legalName}</span>
                          <span className="font-bold text-white text-sm">{fullName}</span>
                        </div>
                      )}

                      {dob && (
                        <div>
                          <span className="text-[9px] text-slate-500 font-bold uppercase block font-mono">{r.dob}</span>
                          <span className="font-semibold text-slate-200">{new Date(dob).toLocaleDateString(intlLocale)}</span>
                        </div>
                      )}

                      {nationality && (
                        <div>
                          <span className="text-[9px] text-slate-500 font-bold uppercase block font-mono">{r.nationality}</span>
                          <span className="font-semibold text-slate-200">{nationality}</span>
                        </div>
                      )}

                      {bvnTaxId && (
                        <div>
                          <span className="text-[9px] text-slate-500 font-bold uppercase block font-mono">{r.taxId}</span>
                          <span className="font-semibold font-mono text-slate-200">{bvnTaxId}</span>
                        </div>
                      )}

                      {occupation && (
                        <div>
                          <span className="text-[9px] text-slate-500 font-bold uppercase block font-mono">{r.occupation}</span>
                          <span className="font-semibold text-slate-200">{occupation}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 2. Registered Physical Address */}
                  {(addressLine1 || city || state || country) && (
                    <div className="space-y-2">
                      <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block font-mono">{r.address}</span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs bg-black/30 p-4 rounded-2xl border border-white/5">
                        {addressLine1 && (
                          <div>
                            <span className="text-[9px] text-slate-500 font-bold uppercase block font-mono">{r.address1}</span>
                            <span className="font-semibold text-slate-200">{addressLine1}</span>
                          </div>
                        )}

                        {addressLine2 && (
                          <div>
                            <span className="text-[9px] text-slate-500 font-bold uppercase block font-mono">{r.address2}</span>
                            <span className="font-semibold text-slate-200">{addressLine2}</span>
                          </div>
                        )}

                        {city && (
                          <div>
                            <span className="text-[9px] text-slate-500 font-bold uppercase block font-mono">{r.city}</span>
                            <span className="font-semibold text-slate-200">{city}</span>
                          </div>
                        )}

                        {state && (
                          <div>
                            <span className="text-[9px] text-slate-500 font-bold uppercase block font-mono">{r.state}</span>
                            <span className="font-semibold text-slate-200">{state}</span>
                          </div>
                        )}

                        {postalCode && (
                          <div>
                            <span className="text-[9px] text-slate-500 font-bold uppercase block font-mono">{r.postalCode}</span>
                            <span className="font-semibold font-mono text-slate-200">{postalCode}</span>
                          </div>
                        )}

                        {country && (
                          <div>
                            <span className="text-[9px] text-slate-500 font-bold uppercase block font-mono">{r.country}</span>
                            <span className="font-semibold text-slate-200">{country}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* 3. Financial & Trading Attributes */}
                  {(sourceOfFunds || purposeOfAccount || isImporter !== undefined) && (
                    <div className="space-y-2">
                      <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block font-mono">{r.financial}</span>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs bg-black/30 p-4 rounded-2xl border border-white/5">
                        {sourceOfFunds && (
                          <div>
                            <span className="text-[9px] text-slate-500 font-bold uppercase block font-mono">{r.sourceOfFunds}</span>
                            <span className="font-semibold text-slate-200">{sourceOfFunds}</span>
                          </div>
                        )}

                        {purposeOfAccount && (
                          <div>
                            <span className="text-[9px] text-slate-500 font-bold uppercase block font-mono">{r.purpose}</span>
                            <span className="font-semibold text-slate-200">{purposeOfAccount}</span>
                          </div>
                        )}

                        {isImporter !== undefined && (
                          <div>
                            <span className="text-[9px] text-slate-500 font-bold uppercase block font-mono">{r.isImporter}</span>
                            <span className={cn("font-bold text-xs px-2 py-0.5 rounded font-mono inline-block mt-0.5", isImporter ? "bg-amber-500/10 text-amber-400 border border-amber-500/20" : "bg-white/5 text-slate-400")}>
                              {isImporter ? r.importerYes : r.importerNo}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* 4. Contact Details */}
                  {(contactEmail || contactPhone) && (
                    <div className="space-y-2">
                      <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block font-mono">{r.contact}</span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-black/30 p-4 rounded-2xl border border-white/5">
                        {contactEmail && (
                          <div>
                            <span className="text-[9px] text-slate-500 font-bold uppercase block font-mono">{r.contactEmail}</span>
                            <span className="font-semibold text-slate-200">{contactEmail}</span>
                          </div>
                        )}

                        {contactPhone && (
                          <div>
                            <span className="text-[9px] text-slate-500 font-bold uppercase block font-mono">{r.contactPhone}</span>
                            <span className="font-semibold font-mono text-slate-200">{contactPhone}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* 5. Counterparties */}
                  {counterpartiesList.length > 0 && (
                    <div className="space-y-2">
                      <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block font-mono">{r.counterparties(counterpartiesList.length)}</span>
                      <div className="space-y-2">
                        {counterpartiesList.map((cp: any, idx: number) => (
                          <div key={idx} className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 bg-black/40 border border-white/5 rounded-xl text-xs">
                            <div>
                              <span className="text-[9px] text-slate-500 font-bold uppercase block font-mono">{r.country}</span>
                              <span className="font-semibold text-white">{cp.country || t.common.notAvailable}</span>
                            </div>
                            <div>
                              <span className="text-[9px] text-slate-500 font-bold uppercase block font-mono">{r.relationship}</span>
                              <span className="font-semibold text-slate-200">{cp.relationship || t.common.notAvailable}</span>
                            </div>
                            <div>
                              <span className="text-[9px] text-slate-500 font-bold uppercase block font-mono">{r.paymentPurpose}</span>
                              <span className="font-semibold text-slate-200">{cp.purpose || t.common.notAvailable}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: COMPANY PROFILE (FOR BUSINESS) */}
              {detailTab === 'company' && isBiz && (
                <div className="space-y-4">
                  <span className="text-[10px] text-cyan-400 font-bold uppercase tracking-wider block font-mono">{r.corporate}</span>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs bg-cyan-950/20 p-5 rounded-2xl border border-cyan-500/10">
                    {companyLegalName && (
                      <div>
                        <span className="text-[9px] text-cyan-500 font-bold uppercase block font-mono">{r.companyName}</span>
                        <span className="font-bold text-white text-sm">{companyLegalName}</span>
                      </div>
                    )}

                    {companyRegistrationNo && (
                      <div>
                        <span className="text-[9px] text-cyan-500 font-bold uppercase block font-mono">{r.registration}</span>
                        <span className="font-mono font-bold text-cyan-300">{companyRegistrationNo}</span>
                      </div>
                    )}

                    {industry && (
                      <div>
                        <span className="text-[9px] text-cyan-500 font-bold uppercase block font-mono">{r.industry}</span>
                        <span className="font-semibold text-slate-200 capitalize">{industry}</span>
                      </div>
                    )}

                    {countryOfIncorporation && (
                      <div>
                        <span className="text-[9px] text-cyan-500 font-bold uppercase block font-mono">{r.incorporation}</span>
                        <span className="font-semibold text-slate-200">{countryOfIncorporation}</span>
                      </div>
                    )}

                    {annualRevenue && (
                      <div>
                        <span className="text-[9px] text-cyan-500 font-bold uppercase block font-mono">{r.revenue}</span>
                        <span className="font-semibold font-mono text-cyan-200">{annualRevenue}</span>
                      </div>
                    )}

                    {businessWebsite && (
                      <div>
                        <span className="text-[9px] text-cyan-500 font-bold uppercase block font-mono">{r.website}</span>
                        <a href={businessWebsite.startsWith('http') ? businessWebsite : `https://${businessWebsite}`} target="_blank" rel="noreferrer" className="font-semibold text-cyan-400 underline hover:text-cyan-300">
                          {businessWebsite}
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 3: SUBMITTED DOCUMENTS */}
              {detailTab === 'documents' && (
                <div className="space-y-4">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block font-mono">{r.vault(docsList.length)}</span>

                  {docsList.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {docsList.map((doc: any, index: number) => {
                        const rawType = doc.docType || doc.doc_type || doc.type || doc.title || `document_${index + 1}`;
                        const docTitle = formatDocTitle(rawType);
                        const docUrl = doc.docUrl || doc.doc_url || doc.url || doc.file_url || doc.link;
                        const status = doc.status || 'pending';

                        return (
                          <div key={doc.id || index} className="bg-black/30 border border-white/5 rounded-2xl p-4 flex items-center justify-between text-xs space-x-3">
                            <div className="flex items-center space-x-3 min-w-0 flex-1">
                              <div className="p-2.5 bg-primary-500/10 border border-primary-500/20 rounded-xl text-primary-400 shrink-0">
                                <FileText className="h-5 w-5" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <span className="font-bold text-white block truncate text-xs">{docTitle}</span>
                                <div className="flex items-center space-x-2 mt-0.5">
                                  <span className={cn(
                                    "text-[9px] font-mono font-bold uppercase px-1.5 py-0.2 rounded border",
                                    status === 'approved' ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" :
                                    status === 'rejected' ? "bg-rose-500/10 text-rose-400 border-rose-500/20" :
                                    "bg-amber-500/10 text-amber-400 border-amber-500/20"
                                  )}>
                                    {t.common.status(status)}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center space-x-1.5 shrink-0">
                              {docUrl ? (
                                <>
                                  <button
                                    onClick={() => {
                                      setPreviewUrl(docUrl);
                                      setPreviewName(docTitle);
                                      setIsPreviewOpen(true);
                                    }}
                                    className="px-3 py-1.5 bg-primary-500/10 hover:bg-primary-500/20 text-primary-400 rounded-xl text-xs font-bold transition flex items-center space-x-1 cursor-pointer"
                                  >
                                    <Eye className="h-3.5 w-3.5" />
                                    <span>{r.preview}</span>
                                  </button>
                                  <a
                                    href={docUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="p-1.5 bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white rounded-xl transition"
                                    title={r.openNewTab}
                                  >
                                    <ExternalLink className="h-3.5 w-3.5" />
                                  </a>
                                </>
                              ) : (
                                <span className="text-[10px] text-slate-500 italic">{r.noLink}</span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="p-8 text-center bg-black/20 rounded-2xl border border-white/5 text-slate-500 text-xs">
                      {r.noDocs}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-6 border-t border-white/5 bg-black/40 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-2 w-full sm:w-auto">
            {onReleaseManualLock && (
              <Button
                size="small"
                variant="ghost"
                onClick={() => setConfirmAction({
                  type: 'release',
                  userId: selectedUserId,
                  title: r.releaseTitle,
                  description: r.releaseDesc(fullName || r.thisUser),
                  variant: 'warning'
                })}
                className="text-xs text-amber-400 hover:text-amber-300"
              >
                {r.release}
              </Button>
            )}

            {onResetUserKyc && (
              <Button
                size="small"
                variant="ghost"
                onClick={() => setConfirmAction({
                  type: 'reset',
                  userId: selectedUserId,
                  title: r.resetTitle,
                  description: r.resetDesc(fullName || r.thisUser),
                  variant: 'danger'
                })}
                className="text-xs text-rose-400 hover:text-rose-300"
              >
                {r.reset}
              </Button>
            )}
          </div>

          <div className="flex items-center space-x-3 w-full sm:w-auto justify-end">
            <Button
              size="small"
              variant="destructive"
              onClick={() => {
                setRejectingId(selectedUserId);
                setRejectionReason('');
              }}
              className="text-xs font-bold rounded-xl h-10 px-5"
            >
              {r.reject}
            </Button>

            <Button
              size="small"
              onClick={() => setConfirmAction({
                type: 'approve',
                userId: selectedUserId,
                title: r.approveTitle,
                description: r.approveDesc(fullName || r.thisUser),
                variant: 'success'
              })}
              isLoading={isApprovePending}
              className="text-xs font-bold rounded-xl h-10 px-6 bg-emerald-600 hover:bg-emerald-500 text-white"
            >
              {r.approve}
            </Button>
          </div>
        </div>
      </div>

      {/* REJECTION REASON MODAL */}
      {rejectingId && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-md z-[110] flex items-center justify-center p-4">
          <div className="bg-[#0A0F1D] border border-rose-500/20 rounded-3xl w-full max-w-md p-6 space-y-4 shadow-2xl">
            <div className="flex items-center space-x-3 text-rose-400">
              <ShieldAlert className="h-6 w-6" />
              <h4 className="font-bold text-base text-white">{r.rejectTitle}</h4>
            </div>

            <p className="text-xs text-slate-400">
              {r.rejectHint}
            </p>

            <textarea
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder={r.rejectPlaceholder}
              rows={3}
              className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-rose-500/60 font-sans"
            />

            <div className="flex items-center justify-end space-x-3 pt-2">
              <Button
                size="small"
                variant="ghost"
                onClick={() => setRejectingId(null)}
                className="text-xs"
              >
                {t.common.cancel}
              </Button>

              <Button
                size="small"
                variant="destructive"
                disabled={!rejectionReason.trim()}
                isLoading={isRejectPending}
                onClick={() => {
                  onReject({ id: rejectingId, reason: rejectionReason });
                  setRejectingId(null);
                }}
                className="text-xs font-bold"
              >
                {r.rejectConfirm}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* FILE PREVIEW DIALOG */}
      <FilePreviewDialog
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        url={previewUrl}
        fileName={previewName}
      />

      {/* CONFIRMATION MODAL */}
      {confirmAction && (
        <ConfirmModal
          open={Boolean(confirmAction)}
          onClose={() => setConfirmAction(null)}
          onConfirm={handleConfirmExecute}
          title={confirmAction.title}
          description={confirmAction.description}
          variant={confirmAction.variant}
          confirmText={r.confirmAction}
          isLoading={isApprovePending}
        />
      )}
    </div>
  );

  return createPortal(modalContent, document.body);
}
