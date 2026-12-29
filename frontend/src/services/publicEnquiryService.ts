import {
  AdmissionEnquiryCreatePayload,
  AdmissionEnquiryPublicCreateResponse,
} from '../types/api';
import { publicApiClient } from './publicApiClient';

export const publicEnquiryService = {
  async submitEnquiry(
    payload: AdmissionEnquiryCreatePayload
  ): Promise<AdmissionEnquiryPublicCreateResponse> {
    const { data } = await publicApiClient.post<AdmissionEnquiryPublicCreateResponse>(
      '/public/admission-enquiries',
      payload
    );
    return data;
  },
};
