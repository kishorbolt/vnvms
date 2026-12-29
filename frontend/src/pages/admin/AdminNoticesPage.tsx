import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Archive,
  Calendar,
  CheckCircle2,
  Eye,
  Pencil,
  Pin,
  PlusCircle,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { PaginationControls } from '../../components/common/PaginationControls';
import { StatusBadge } from '../../components/common/StatusBadge';
import { DeleteConfirmModal } from '../../components/admin/DeleteConfirmModal';
import { SuccessToast } from '../../components/admin/SuccessToast';
import { NoticeDetailModal } from '../../components/public/NoticeDetailModal';
import { adminNoticeService } from '../../services/adminNoticeService';
import { NoticeAdmin, NoticeCategory, NoticeStatus, PaginationMeta } from '../../types/api';
import { extractErrorMessage, formatDate } from '../../utils/format';

export const AdminNoticesPage: React.FC = () => {
  const [notices, setNotices] = useState<NoticeAdmin[]>([]);
  const [categories, setCategories] = useState<NoticeCategory[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    page_size: 15,
    total_items: 0,
    total_pages: 0,
    has_next: false,
    has_prev: false,
  });

  const [statusFilter, setStatusFilter] = useState<NoticeStatus | ''>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('');
  const [searchInput, setSearchInput] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [page, setPage] = useState<number>(1);

  const [loading, setLoading] = useState<boolean>(true);
  const [actionId, setActionId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [previewNotice, setPreviewNotice] = useState<NoticeAdmin | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<NoticeAdmin | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const deleteInFlightRef = useRef<boolean>(false);

  useEffect(() => {
    adminNoticeService.getAdminCategories().then(setCategories).catch(() => {});
  }, []);

  const loadNotices = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminNoticeService.getAdminNotices({
        page,
        page_size: 15,
        status: statusFilter,
        category_id: categoryFilter || undefined,
        search: searchTerm || undefined,
      });
      setNotices(data.items);
      setMeta(data.meta);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to fetch notices.'));
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, categoryFilter, searchTerm]);

  useEffect(() => {
    loadNotices();
  }, [loadNotices]);

  const handlePublish = async (id: string) => {
    setActionId(id);
    setError(null);
    setFeedback(null);
    try {
      await adminNoticeService.publishNotice(id);
      setFeedback('Notice published and is now visible on the public Notice Board.');
      await loadNotices();
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to publish notice.'));
    } finally {
      setActionId(null);
    }
  };

  const handleArchive = async (id: string) => {
    setActionId(id);
    setError(null);
    setFeedback(null);
    try {
      await adminNoticeService.archiveNotice(id);
      setFeedback('Notice archived and removed from public view.');
      await loadNotices();
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to archive notice.'));
    } finally {
      setActionId(null);
    }
  };

  const openDeleteModal = (notice: NoticeAdmin) => {
    if (deleteInFlightRef.current) return;
    setDeleteError(null);
    setDeleteTarget(notice);
  };

  const closeDeleteModal = () => {
    if (deleteInFlightRef.current || isDeleting) return;
    setDeleteTarget(null);
    setDeleteError(null);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleteInFlightRef.current) return;
    deleteInFlightRef.current = true;
    setIsDeleting(true);
    setActionId(deleteTarget.id);
    setDeleteError(null);
    setError(null);
    setFeedback(null);
    try {
      await adminNoticeService.deleteNotice(deleteTarget.id);
      setDeleteTarget(null);
      setToastMessage('Notice deleted permanently.');
      await loadNotices();
    } catch (err) {
      setDeleteError(extractErrorMessage(err, 'Unable to delete notice.'));
    } finally {
      deleteInFlightRef.current = false;
      setIsDeleting(false);
      setActionId(null);
    }
  };

  const renderNoticeActions = (notice: NoticeAdmin, busy: boolean, variant: 'table' | 'card') => {
    const isCard = variant === 'card';
    const baseBtn = isCard
      ? 'min-h-[38px] max-w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors'
      : 'h-9 w-9 inline-flex items-center justify-center rounded-lg border transition-colors shrink-0';

    return (
      <>
        <button
          type="button"
          onClick={() => setPreviewNotice(notice)}
          title="Preview Notice"
          aria-label={`View notice ${notice.title}`}
          className={`${baseBtn} border-slate-200 bg-white text-slate-700 hover:bg-slate-100`}
        >
          <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
          {isCard && <span>View</span>}
        </button>

        <Link
          to={`/admin/notices/edit/${notice.id}`}
          title="Edit Notice"
          aria-label={`Edit notice ${notice.title}`}
          className={`${baseBtn} border-slate-200 bg-white text-navy-700 hover:bg-navy-50`}
        >
          <Pencil className="h-4 w-4 shrink-0" aria-hidden="true" />
          {isCard && <span>Edit</span>}
        </Link>

        {notice.status !== 'PUBLISHED' && (
          <button
            type="button"
            disabled={busy}
            onClick={() => handlePublish(notice.id)}
            title="Publish Notice"
            aria-label={`Publish notice ${notice.title}`}
            className={`${baseBtn} border-emerald-200 bg-emerald-50/70 text-emerald-700 hover:bg-emerald-100 disabled:opacity-50`}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            {isCard && <span>Publish</span>}
          </button>
        )}

        {notice.status !== 'ARCHIVED' && (
          <button
            type="button"
            disabled={busy}
            onClick={() => handleArchive(notice.id)}
            title="Archive Notice"
            aria-label={`Archive notice ${notice.title}`}
            className={`${baseBtn} border-amber-200 bg-amber-50/70 text-amber-700 hover:bg-amber-100 disabled:opacity-50`}
          >
            <Archive className="h-4 w-4 shrink-0" aria-hidden="true" />
            {isCard && <span>Archive</span>}
          </button>
        )}

        <button
          type="button"
          disabled={busy}
          onClick={() => openDeleteModal(notice)}
          title="Delete Notice"
          aria-label={`Delete notice ${notice.title}`}
          className={`${baseBtn} border-rose-200 bg-rose-50/70 text-rose-700 hover:bg-rose-100 disabled:opacity-50`}
        >
          <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          {isCard && <span>Delete</span>}
        </button>
      </>
    );
  };

  return (
    <div className="space-y-6 w-full min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 flex-1">
          <h2 className="font-serif text-2xl font-bold text-slate-900">Notice Management</h2>
          <p className="text-sm text-slate-600">
            Create, edit, publish, archive, and manage school circulars.
          </p>
        </div>
        <Link
          to="/admin/notices/create"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold shadow-sm transition-colors shrink-0"
        >
          <PlusCircle className="h-4 w-4 shrink-0" />
          Create Notice
        </Link>
      </div>

      {feedback && (
        <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800">
          {feedback}
        </div>
      )}
      {error && (
        <div className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800 flex flex-wrap items-center justify-between gap-3">
          <span>{error}</span>
          <button
            type="button"
            onClick={loadNotices}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-700 text-white text-xs font-semibold hover:bg-rose-800"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="w-full min-w-0 bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-col lg:flex-row gap-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setSearchTerm(searchInput.trim());
          }}
          className="flex-1 min-w-0 flex gap-2"
        >
          <div className="relative flex-1 min-w-0">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search title or description..."
              className="w-full min-w-0 pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold transition-colors shrink-0"
          >
            Search
          </button>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:items-center gap-2.5 w-full lg:w-auto min-w-0">
          <select
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value as NoticeStatus | '');
            }}
            className="w-full min-w-0 px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
            aria-label="Filter by status"
          >
            <option value="">All Statuses</option>
            <option value="PUBLISHED">Published</option>
            <option value="DRAFT">Draft</option>
            <option value="EXPIRED">Expired</option>
            <option value="ARCHIVED">Archived</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => {
              setPage(1);
              setCategoryFilter(e.target.value);
            }}
            className="w-full min-w-0 px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
            aria-label="Filter by category"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Responsive Notice List & Desktop Table */}
      <div className="w-full min-w-0 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <LoadingSpinner label="Loading notices..." />
        ) : notices.length === 0 ? (
          <div className="p-10 text-center text-slate-500 text-sm">
            No notices match the selected filters.
          </div>
        ) : (
          <>
            {/* Mobile Notice Cards */}
            <div className="md:hidden p-3 space-y-3 bg-ivory-50/40">
              {notices.map((notice) => {
                const busy = actionId === notice.id;
                const mediaSummary = [
                  notice.featured_image ? 'Image' : null,
                  notice.pdf_attachment ? 'PDF' : null,
                  notice.video_url ? 'Video' : null,
                ]
                  .filter(Boolean)
                  .join(' • ');

                return (
                  <article
                    key={notice.id}
                    className="w-full min-w-0 bg-white rounded-xl border border-slate-200 p-4 shadow-2xs space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold bg-ivory-100 text-navy-900 border border-amber-200 max-w-full break-words">
                        {notice.category.name}
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={notice.status} />
                        {notice.is_pinned ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                            <Pin className="h-3 w-3 shrink-0" aria-hidden="true" />
                            Pinned
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">Not Pinned</span>
                        )}
                      </div>
                    </div>

                    <div className="min-w-0 space-y-1">
                      <h3 className="font-serif text-base font-bold text-navy-950 break-words leading-snug">
                        {notice.title}
                      </h3>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-orange-500 shrink-0" aria-hidden="true" />
                          Published: {formatDate(notice.published_at || notice.created_at)}
                        </span>
                        {mediaSummary && <span className="text-slate-500">{mediaSummary}</span>}
                      </div>
                    </div>

                    <div className="w-full min-w-0 flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
                      {renderNoticeActions(notice, busy, 'card')}
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600">
                  <tr>
                    <th className="px-4 py-3 text-left">Notice Title</th>
                    <th className="px-4 py-3 text-left">Category</th>
                    <th className="px-4 py-3 text-left">Publication Date</th>
                    <th className="px-4 py-3 text-left">Status</th>
                    <th className="px-4 py-3 text-left">Pinned</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {notices.map((notice) => {
                    const busy = actionId === notice.id;
                    return (
                      <tr key={notice.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3.5 max-w-xs">
                          <p className="font-semibold text-slate-900 truncate">{notice.title}</p>
                          <p className="text-xs text-slate-500">
                            {notice.featured_image ? 'Image • ' : ''}
                            {notice.pdf_attachment ? 'PDF • ' : ''}
                            {notice.video_url ? 'Video' : ''}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 text-slate-700 whitespace-nowrap">
                          {notice.category.name}
                        </td>
                        <td className="px-4 py-3.5 text-slate-600 whitespace-nowrap">
                          {formatDate(notice.published_at || notice.created_at)}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <StatusBadge status={notice.status} />
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          {notice.is_pinned ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                              <Pin className="h-3.5 w-3.5 shrink-0" /> Pinned
                            </span>
                          ) : (
                            <span className="text-xs text-slate-400">No</span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {renderNoticeActions(notice, busy, 'table')}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
        <div className="px-4 pb-4">
          <PaginationControls meta={meta} onPageChange={setPage} />
        </div>
      </div>

      <NoticeDetailModal notice={previewNotice} onClose={() => setPreviewNotice(null)} />

      <DeleteConfirmModal
        isOpen={deleteTarget !== null}
        heading="Delete Notice?"
        itemTitle={deleteTarget?.title || ''}
        description="Are you sure you want to permanently delete this item?"
        warningText="This action cannot be undone."
        isDeleting={isDeleting}
        error={deleteError}
        onCancel={closeDeleteModal}
        onConfirm={handleConfirmDelete}
      />

      <SuccessToast message={toastMessage} onDismiss={() => setToastMessage(null)} />
    </div>
  );
};
