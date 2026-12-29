import { adminNoticeService } from './adminNoticeService';
import { publicNoticeService } from './publicNoticeService';

export type { PublicNoticeQuery } from './publicNoticeService';
export type { AdminNoticeQuery, NoticeFormPayload } from './adminNoticeService';
export { publicNoticeService, adminNoticeService };

export const noticeService = {
  ...publicNoticeService,
  ...adminNoticeService,
};
