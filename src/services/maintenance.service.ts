import api from '@/lib/axios';

export interface MaintenanceResponse {
  maintenanceMode?: boolean;
  maintenance_mode?: boolean;
  message?: string;
}

export const getMaintenanceStatus = async (): Promise<MaintenanceResponse> => {
  const response = await api.get('/maintenance');
  return response.data;
};

export const maintenanceService = {
  getMaintenanceStatus,
};

export default maintenanceService;
