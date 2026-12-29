import {
  GalleryItem,
  NoticeCategory,
  NoticePublic,
  PaginatedResponse,
  SchoolProfile,
} from '../types/api';
import { publicApiClient } from './publicApiClient';

export interface PublicNoticeQuery {
  page?: number;
  page_size?: number;
  category_slug?: string;
  search?: string;
  pinned_only?: boolean;
}

export const publicNoticeService = {
  async getPublicNotices(params: PublicNoticeQuery = {}): Promise<PaginatedResponse<NoticePublic>> {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== false)
    );
    const { data } = await publicApiClient.get<PaginatedResponse<NoticePublic>>('/public/notices', {
      params: cleanParams,
    });
    return data;
  },

  async getFeaturedNotices(limit = 4): Promise<NoticePublic[]> {
    const { data } = await publicApiClient.get<NoticePublic[]>('/public/notices/featured', {
      params: { limit },
    });
    return data;
  },

  async getPublicCategories(): Promise<NoticeCategory[]> {
    const { data } = await publicApiClient.get<NoticeCategory[]>('/public/notices/categories');
    return data;
  },

  async getPublicNoticeById(noticeId: string): Promise<NoticePublic> {
    const { data } = await publicApiClient.get<NoticePublic>(`/public/notices/${noticeId}`);
    return data;
  },

  async getSchoolProfile(): Promise<SchoolProfile> {
    const { data } = await publicApiClient.get<SchoolProfile>('/public/school-profile');
    return data;
  },

  async getPublicGallery(category?: string): Promise<GalleryItem[]> {
    const { data } = await publicApiClient.get<GalleryItem[]>('/public/gallery', {
      params: category ? { category } : undefined,
    });
    return data;
  },
};
