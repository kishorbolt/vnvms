import {
  AdmissionEnquiryAdmin,
  AdmissionEnquiryStatus,
  AdmissionEnquiryUpdatePayload,
  MessageResponse,
  PaginatedResponse,
} from '../types/api';
import { apiClient } from './apiClient';

export interface AdminEnquiryQuery {
  page?: number;
  page_size?: number;
  status?: AdmissionEnquiryStatus | '';
  search?: string;
}

export const adminEnquiryService = {
  async listEnquiries(
    params: AdminEnquiryQuery = {}
  ): Promise<PaginatedResponse<AdmissionEnquiryAdmin>> {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '')
    );
    const { data } = await apiClient.get<PaginatedResponse<AdmissionEnquiryAdmin>>(
      '/admin/admission-enquiries',
      { params: cleanParams }
    );
    return data;
  },

  async updateEnquiry(
    enquiryId: string,
    payload: AdmissionEnquiryUpdatePayload
  ): Promise<AdmissionEnquiryAdmin> {
    const { data } = await apiClient.patch<AdmissionEnquiryAdmin>(
      `/admin/admission-enquiries/${enquiryId}`,
      payload
    );
    return data;
  },

  async deleteEnquiry(enquiryId: string): Promise<MessageResponse> {
    const { data } = await apiClient.delete<MessageResponse>(
      `/admin/admission-enquiries/${enquiryId}`
    );
    return data;
  },
};
