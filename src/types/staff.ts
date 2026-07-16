// Staff related TypeScript interfaces generated from Swagger definitions

export interface StaffMember {
  id: string;
  email: string;
  role: string;
  status: 'active' | 'disabled' | 'pending';
  createdAt: string; // ISO date string
  updatedAt: string;
  // Additional fields can be added as they appear in the API response
  // e.g., permissions?: string[];
}

export interface InviteStaffPayload {
  email: string;
  role: string;
}

export interface Role {
  name: string;
  description?: string;
  permissions: string[];
}

export type Permission = string; // Permission identifiers are strings like "admin:users:read"

export interface UpdateStaffPayload {
  role?: string;
  customPermissions?: string[];
  revokedPermissions?: string[];
}
