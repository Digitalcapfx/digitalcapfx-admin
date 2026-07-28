'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminService, StaffInviteRequest, UpdateStaffRequest } from '@/services/admin.service';
import { toast } from 'sonner';

// Modular Components
import { StaffHeader } from './components/StaffHeader';
import { StaffInviteModal } from './components/StaffInviteModal';
import { StaffCardGrid } from './components/StaffCardGrid';
import { StaffRbacModal } from './components/StaffRbacModal';
import { RolesMatrixSection } from './components/RolesMatrixSection';
import { DepartmentsSection } from './components/DepartmentsSection';

export default function StaffTab() {
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<'members' | 'departments' | 'matrix'>('members');
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [editingStaffId, setEditingStaffId] = useState<string | null>(null);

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

  const departmentsQuery = useQuery({
    queryKey: ['adminDepartments'],
    queryFn: () => adminService.getDepartments(),
  });

  const staffDetailQuery = useQuery({
    queryKey: ['adminStaffDetail', editingStaffId],
    queryFn: () => adminService.getStaffDetail(editingStaffId!),
    enabled: Boolean(editingStaffId),
  });

  // Mutations
  const inviteStaffMutation = useMutation({
    mutationFn: (payload: StaffInviteRequest) => adminService.inviteStaff(payload),
    onSuccess: () => {
      toast.success('Staff invitation dispatched via email.');
      setIsInviteModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ['adminStaff'] });
    },
    onError: (err: any) => {
      const msg = err.response?.data?.error?.message || 'Failed to invite staff member.';
      toast.error(msg);
    }
  });

  const updateStaffMutation = useMutation({
    mutationFn: (payload: { id: string; req: UpdateStaffRequest }) => adminService.updateStaff(payload.id, payload.req),
    onSuccess: () => {
      toast.success('Staff RBAC permissions updated successfully.');
      setEditingStaffId(null);
      queryClient.invalidateQueries({ queryKey: ['adminStaff'] });
    },
    onError: (err: any) => {
      const msg = err.response?.data?.error?.message || 'Failed to update staff permissions.';
      toast.error(msg);
    }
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

  const removeStaffMutation = useMutation({
    mutationFn: (id: string) => adminService.removeStaff(id),
    onSuccess: () => {
      toast.success('Staff member account removed.');
      queryClient.invalidateQueries({ queryKey: ['adminStaff'] });
    },
    onError: () => toast.error('Failed to remove staff account.')
  });

  const resendInviteMutation = useMutation({
    mutationFn: (id: string) => adminService.resendStaffInvite(id),
    onSuccess: () => {
      toast.success('Staff invitation email resent.');
    },
    onError: () => toast.error('Failed to resend staff invitation.')
  });

  const revokeInviteMutation = useMutation({
    mutationFn: (id: string) => adminService.revokeStaffInvite(id),
    onSuccess: () => {
      toast.success('Staff invitation revoked.');
      queryClient.invalidateQueries({ queryKey: ['adminStaff'] });
    },
    onError: () => toast.error('Failed to revoke staff invitation.')
  });

  // Department Mutations
  const createDepartmentMutation = useMutation({
    mutationFn: (payload: { name: string; description?: string }) => adminService.createDepartment(payload),
    onSuccess: () => {
      toast.success('Department created successfully.');
      queryClient.invalidateQueries({ queryKey: ['adminDepartments'] });
    },
    onError: () => toast.error('Failed to create department.')
  });

  const updateDepartmentMutation = useMutation({
    mutationFn: (payload: { id: string; req: { name?: string; description?: string } }) => adminService.updateDepartment(payload.id, payload.req),
    onSuccess: () => {
      toast.success('Department updated successfully.');
      queryClient.invalidateQueries({ queryKey: ['adminDepartments'] });
    },
    onError: () => toast.error('Failed to update department.')
  });

  const deleteDepartmentMutation = useMutation({
    mutationFn: (id: string) => adminService.deleteDepartment(id),
    onSuccess: () => {
      toast.success('Department deleted successfully.');
      queryClient.invalidateQueries({ queryKey: ['adminDepartments'] });
    },
    onError: () => toast.error('Failed to delete department.')
  });

  // Resolve Data Arrays
  const rolesResponse = rolesQuery.data?.data || rolesQuery.data || [];
  const rolesList = Array.isArray(rolesResponse) ? rolesResponse : rolesResponse.roles || [];

  const permissionsResponse = permissionsQuery.data?.data || permissionsQuery.data || {};
  const permissionsGroups = Array.isArray(permissionsResponse.groups) 
    ? permissionsResponse.groups 
    : Array.isArray(permissionsResponse) 
    ? permissionsResponse 
    : [];

  const departmentsResponse = departmentsQuery.data?.data || departmentsQuery.data || [];
  const departmentsList = Array.isArray(departmentsResponse) ? departmentsResponse : departmentsResponse.departments || [];

  const rawStaff = staffQuery.data?.data || staffQuery.data;
  const staffList = Array.isArray(rawStaff) ? rawStaff : Array.isArray(rawStaff?.staff) ? rawStaff.staff : [];

  return (
    <div className="space-y-6 text-left font-sans">
      {/* 1. Header Bar */}
      <StaffHeader onOpenInvite={() => setIsInviteModalOpen(true)} />

      {/* Main Sub-Navigation */}
      <div className="flex space-x-4 border-b border-white/5 pb-2">
        <button
          onClick={() => setActiveTab('members')}
          className={`text-xs font-semibold pb-2 border-b-2 transition cursor-pointer ${
            activeTab === 'members' 
              ? 'border-primary-500 text-white' 
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Team Members ({staffList.length})
        </button>

        <button
          onClick={() => setActiveTab('departments')}
          className={`text-xs font-semibold pb-2 border-b-2 transition cursor-pointer ${
            activeTab === 'departments' 
              ? 'border-primary-500 text-white' 
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Departments ({departmentsList.length})
        </button>

        <button
          onClick={() => setActiveTab('matrix')}
          className={`text-xs font-semibold pb-2 border-b-2 transition cursor-pointer ${
            activeTab === 'matrix' 
              ? 'border-primary-500 text-white' 
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Roles & Permissions Matrix
        </button>
      </div>

      {/* 2. Main Content Tab Views */}
      {activeTab === 'members' && (
        <StaffCardGrid
          staffList={staffList}
          isLoading={staffQuery.isLoading}
          onEditStaff={(id) => setEditingStaffId(id)}
          onDisableStaff={(id) => disableStaffMutation.mutate(id)}
          onEnableStaff={(id) => enableStaffMutation.mutate(id)}
          onRemoveStaff={(id) => removeStaffMutation.mutate(id)}
          onResendInvite={(id) => resendInviteMutation.mutate(id)}
          onRevokeInvite={(id) => revokeInviteMutation.mutate(id)}
          isDisablePending={disableStaffMutation.isPending}
          isEnablePending={enableStaffMutation.isPending}
          isRemovePending={removeStaffMutation.isPending}
        />
      )}

      {activeTab === 'departments' && (
        <DepartmentsSection
          departmentsList={departmentsList}
          isLoading={departmentsQuery.isLoading}
          onCreateDepartment={(payload) => createDepartmentMutation.mutate(payload)}
          onUpdateDepartment={(payload) => updateDepartmentMutation.mutate(payload)}
          onDeleteDepartment={(id) => deleteDepartmentMutation.mutate(id)}
          isCreatePending={createDepartmentMutation.isPending}
          isUpdatePending={updateDepartmentMutation.isPending}
          isDeletePending={deleteDepartmentMutation.isPending}
        />
      )}

      {activeTab === 'matrix' && (
        <RolesMatrixSection
          rolesList={rolesList}
          permissionsGroups={permissionsGroups}
          isLoading={rolesQuery.isLoading || permissionsQuery.isLoading}
        />
      )}

      {/* 3. Invite Staff Modal */}
      <StaffInviteModal
        open={isInviteModalOpen}
        onClose={() => setIsInviteModalOpen(false)}
        onInvite={(payload) => inviteStaffMutation.mutate(payload)}
        isInviting={inviteStaffMutation.isPending}
        rolesList={rolesList}
        permissionsGroups={permissionsGroups}
        departmentsList={departmentsList}
      />

      {/* 4. Edit Staff RBAC Modal */}
      <StaffRbacModal
        editingStaffId={editingStaffId}
        staffDetailQuery={staffDetailQuery}
        onClose={() => setEditingStaffId(null)}
        onUpdateStaff={(payload) => updateStaffMutation.mutate(payload)}
        isUpdating={updateStaffMutation.isPending}
        rolesList={rolesList}
        permissionsGroups={permissionsGroups}
        departmentsList={departmentsList}
      />
    </div>
  );
}
