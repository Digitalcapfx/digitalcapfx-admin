'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { ConfirmModal } from '@/components/shared/ConfirmModal';
import { Building2, Plus, Edit, Trash2, Users } from 'lucide-react';
import { toast } from 'sonner';
import { useI18n } from '@/i18n/I18nProvider';

interface DepartmentsSectionProps {
  departmentsList: any[];
  isLoading: boolean;
  onCreateDepartment: (payload: { name: string; description?: string }) => void;
  onUpdateDepartment: (payload: { id: string; req: { name?: string; description?: string } }) => void;
  onDeleteDepartment: (id: string) => void;
  isCreatePending: boolean;
  isUpdatePending: boolean;
  isDeletePending: boolean;
}

export function DepartmentsSection({
  departmentsList,
  isLoading,
  onCreateDepartment,
  onUpdateDepartment,
  onDeleteDepartment,
  isCreatePending,
  isUpdatePending,
  isDeletePending
}: DepartmentsSectionProps) {
  const { t, intlLocale } = useI18n();
  const d = t.staff.departments;
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingDept, setEditingDept] = useState<any | null>(null);
  const [deletingDept, setDeletingDept] = useState<any | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const handleOpenCreate = () => {
    setName('');
    setDescription('');
    setIsCreateOpen(true);
  };

  const handleOpenEdit = (dept: any) => {
    setEditingDept(dept);
    setName(dept.name || '');
    setDescription(dept.description || '');
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error(d.nameRequired);
      return;
    }
    onCreateDepartment({
      name: name.trim(),
      description: description.trim() || undefined
    });
    setIsCreateOpen(false);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDept || !name.trim()) return;
    onUpdateDepartment({
      id: editingDept.id,
      req: {
        name: name.trim(),
        description: description.trim() || undefined
      }
    });
    setEditingDept(null);
  };

  if (isLoading) {
    return (
      <div className="bg-[#0C1224] border border-white/5 rounded-3xl p-12 text-center text-xs text-slate-400 animate-pulse font-sans">
        {d.loading}
      </div>
    );
  }

  return (
    <div className="space-y-6 text-left font-sans">
      {/* Action Header */}
      <div className="flex items-center justify-between border-b border-white/5 pb-3">
        <div>
          <h4 className="font-bold text-sm text-white flex items-center space-x-2">
            <Building2 className="h-4 w-4 text-cyan-400" />
            <span>{d.title(departmentsList.length)}</span>
          </h4>
          <p className="text-xs text-slate-400 mt-0.5">
            {d.subtitle}
          </p>
        </div>

        <Button 
          size="small" 
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={handleOpenCreate}
        >
          {d.create}
        </Button>
      </div>

      {/* Grid of Department Cards */}
      {departmentsList.length === 0 ? (
        <div className="bg-[#0C1224] border border-white/5 rounded-3xl p-12 text-center text-xs text-slate-500 font-sans">
          {d.empty}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {departmentsList.map((dept: any) => {
            const id = dept.id;
            const deptName = dept.name || d.fallbackName;
            const deptDesc = dept.description || '';
            const staffCount = dept.staffCount !== undefined ? dept.staffCount : dept.staff_count || 0;
            const createdAt = dept.createdAt || dept.created_at;

            return (
              <div key={id} className="bg-[#0C1224] border border-white/5 rounded-3xl p-5 shadow-xl space-y-4 flex flex-col justify-between hover:border-white/10 transition">
                <div className="space-y-2">
                  <div className="flex justify-between items-start">
                    <h4 className="font-bold text-sm text-white flex items-center space-x-2">
                      <Building2 className="h-4 w-4 text-cyan-400 shrink-0" />
                      <span>{deptName}</span>
                    </h4>

                    <span className="text-[10px] font-mono font-bold bg-cyan-500/10 border border-cyan-500/20 text-cyan-300 px-2 py-0.5 rounded-full flex items-center space-x-1">
                      <Users className="h-3 w-3" />
                      <span>{d.members(staffCount)}</span>
                    </span>
                  </div>

                  {deptDesc && (
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {deptDesc}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-white/5 flex items-center justify-between text-xs">
                  <span className="font-mono text-[10px] text-slate-500">
                    {createdAt ? new Date(createdAt).toLocaleDateString(intlLocale) : d.activeDept}
                  </span>

                  <div className="flex items-center space-x-3">
                    <button
                      onClick={() => handleOpenEdit(dept)}
                      className="flex items-center space-x-1 font-bold text-primary-400 hover:text-primary-300 hover:underline cursor-pointer"
                    >
                      <Edit className="h-3.5 w-3.5" />
                      <span>{t.common.edit}</span>
                    </button>

                    <button
                      onClick={() => setDeletingDept(dept)}
                      className="flex items-center space-x-1 font-bold text-rose-400 hover:text-rose-300 hover:underline cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>{t.common.delete}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CREATE DEPARTMENT MODAL */}
      <Dialog open={isCreateOpen} onOpenChange={(val) => { if (!val && !isCreatePending) setIsCreateOpen(false); }}>
        <DialogContent className="max-w-md p-6 gap-5 select-none text-left font-sans z-[200]">
          <DialogHeader className="border-b border-white/5 pb-3">
            <DialogTitle className="text-base font-bold text-white flex items-center space-x-2">
              <Building2 className="h-5 w-5 text-cyan-400" />
              <span>{d.create}</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-400">
              {d.createDesc}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateSubmit} className="space-y-4">
            <Input 
              label={d.name} 
              placeholder={d.namePlaceholder} 
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />

            <Input 
              label={d.description} 
              placeholder={d.descriptionPlaceholder} 
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />

            <div className="flex items-center justify-end space-x-3 pt-3 border-t border-white/5">
              <Button 
                type="button" 
                size="small" 
                variant="ghost" 
                onClick={() => setIsCreateOpen(false)}
                disabled={isCreatePending}
              >
                {t.common.cancel}
              </Button>
              <Button 
                type="submit" 
                size="small" 
                isLoading={isCreatePending}
              >
                {d.create}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* EDIT DEPARTMENT MODAL */}
      {editingDept && (
        <Dialog open={Boolean(editingDept)} onOpenChange={(val) => { if (!val && !isUpdatePending) setEditingDept(null); }}>
          <DialogContent className="max-w-md p-6 gap-5 select-none text-left font-sans z-[200]">
            <DialogHeader className="border-b border-white/5 pb-3">
              <DialogTitle className="text-base font-bold text-white flex items-center space-x-2">
                <Building2 className="h-5 w-5 text-cyan-400" />
                <span>{d.editTitle}</span>
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-400 font-mono">
                {d.deptId(editingDept.id)}
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleEditSubmit} className="space-y-4">
              <Input 
                label={d.name} 
                placeholder={d.namePlaceholder} 
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />

              <Input 
                label={d.description} 
                placeholder={d.descriptionPlaceholder} 
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />

              <div className="flex items-center justify-end space-x-3 pt-3 border-t border-white/5">
                <Button 
                  type="button" 
                  size="small" 
                  variant="ghost" 
                  onClick={() => setEditingDept(null)}
                  disabled={isUpdatePending}
                >
                  {t.common.cancel}
                </Button>
                <Button 
                  type="submit" 
                  size="small" 
                  isLoading={isUpdatePending}
                >
                  {d.saveChanges}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deletingDept && (
        <ConfirmModal
          open={Boolean(deletingDept)}
          onClose={() => setDeletingDept(null)}
          onConfirm={() => {
            onDeleteDepartment(deletingDept.id);
            setDeletingDept(null);
          }}
          title={d.deleteTitle}
          description={d.deleteDesc(deletingDept.name)}
          variant="danger"
          confirmText={d.deleteTitle}
          isLoading={isDeletePending}
        />
      )}
    </div>
  );
}
