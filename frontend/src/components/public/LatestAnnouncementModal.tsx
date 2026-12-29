import React, { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bell, Calendar, Pin, X } from 'lucide-react';
import { NoticePublic } from '../../types/api';
import { SCHOOL_INFO } from '../../constants/schoolInfo';
import { formatDate, resolveMediaUrl } from '../../utils/format';
import { SchoolEmblem } from '../common/SchoolEmblem';

interface LatestAnnouncementModalProps {
  notice: NoticePublic | null;
  onClose: (noticeId: string) => void;
  onViewFullNotice: (noticeId: string) => void;
}

export const LatestAnnouncementModal: React.FC<LatestAnnouncementModalProps> = ({
  notice,
  onClose,
  onViewFullNotice,
}) => {
  const [imageError, setImageError] = useState(false);
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setImageError(false);
  }, [notice?.id]);

  useEffect(() => {
    if (!notice) return;
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 0);

    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus();
    };
  }, [notice]);

  useEffect(() => {
    if (!notice) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose(notice.id);
        return;
      }

      if (event.key === 'Tab' && dialogRef.current) {
        const focusable = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [notice, onClose]);

  if (!notice) return null;

  const imageUrl = resolveMediaUrl(notice.featured_image?.public_url);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/50 backdrop-blur-[2px] p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onClick={() => onClose(notice.id)}
    >
      <div
        ref={dialogRef}
        className="w-full max-w-2xl max-h-[92dvh] bg-white rounded-2xl border border-amber-200/80 border-t-4 border-t-orange-500 shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Branded School Announcement Header */}
        <div className="px-4 sm:px-6 py-4 bg-ivory-100/85 border-b border-amber-200/70 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="bg-white rounded-xl p-1 border border-amber-200/80 shadow-2xs shrink-0">
              <SchoolEmblem className="h-9 w-9 sm:h-10 sm:w-10" />
            </div>
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-orange-100/80 border border-orange-200 text-orange-800 text-[11px] font-bold uppercase tracking-wider">
                <Bell className="h-3 w-3 text-orange-600" aria-hidden="true" />
                Latest Announcement
              </div>
              <p className="text-xs font-semibold text-navy-900 truncate mt-1">
                {SCHOOL_INFO.name}
              </p>
            </div>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={() => onClose(notice.id)}
            aria-label="Close school announcement"
            className="h-10 w-10 rounded-xl border border-amber-200/80 bg-white text-slate-600 hover:text-navy-950 hover:bg-orange-50 hover:border-orange-300 flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Announcement Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4 sm:space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold bg-orange-50 text-orange-700 border border-orange-200">
                {notice.category.name}
              </span>
              {notice.is_pinned && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-amber-100 text-amber-800">
                  <Pin className="h-3 w-3" aria-hidden="true" />
                  Pinned
                </span>
              )}
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <Calendar className="h-3.5 w-3.5 text-orange-500" aria-hidden="true" />
              {formatDate(notice.published_at || notice.created_at)}
            </span>
          </div>

          <h2
            id={titleId}
            className="font-serif text-xl sm:text-2xl font-bold text-navy-950 leading-snug break-words"
          >
            {notice.title}
          </h2>

          {imageUrl && !imageError && (
            <div className="rounded-xl overflow-hidden border border-amber-200/70 bg-ivory-50 p-2 flex items-center justify-center">
              <img
                src={imageUrl}
                alt={notice.title}
                loading="eager"
                decoding="async"
                onError={() => setImageError(true)}
                className="w-full h-auto max-h-[38vh] sm:max-h-80 object-contain object-center mx-auto"
              />
            </div>
          )}

          <p
            id={descriptionId}
            className="text-sm sm:text-[15px] text-slate-700 leading-relaxed whitespace-pre-line break-words"
          >
            {notice.description}
          </p>
        </div>

        {/* Touch-Friendly Footer Actions */}
        <div className="px-4 sm:px-6 py-3.5 bg-ivory-50 border-t border-slate-200 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onClose(notice.id)}
            className="min-h-[44px] inline-flex items-center justify-center px-5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-colors"
          >
            Close
          </button>
          <Link
            to={`/notices/${notice.id}`}
            onClick={() => onViewFullNotice(notice.id)}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold shadow-sm transition-colors"
          >
            View Full Notice
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
};
