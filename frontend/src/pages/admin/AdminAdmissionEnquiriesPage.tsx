import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  GraduationCap,
  Mail,
  MessageSquare,
  Phone,
  RefreshCw,
  Save,
  Search,
  Trash2,
  User,
} from 'lucide-react';
import { DeleteConfirmModal } from '../../components/admin/DeleteConfirmModal';
import { SuccessToast } from '../../components/admin/SuccessToast';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { PaginationControls } from '../../components/common/PaginationControls';
import { adminEnquiryService } from '../../services/adminEnquiryService';
import {
  AdmissionEnquiryAdmin,
  AdmissionEnquiryStatus,
  PaginationMeta,
} from '../../types/api';
import { extractErrorMessage, formatDateTime } from '../../utils/format';

const STATUS_BADGE_MAP: Record<AdmissionEnquiryStatus, { label: string; classes: string }> = {
  NEW: {
    label: 'New Enquiry',
    classes: 'bg-orange-50 text-orange-800 border-orange-200',
  },
  CONTACTED: {
    label: 'Contacted',
    classes: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  FOLLOW_UP: {
    label: 'Follow Up',
    classes: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  CLOSED: {
    label: 'Closed',
    classes: 'bg-slate-100 text-slate-700 border-slate-200',
  },
};

const FILTER_OPTIONS: Array<{ value: AdmissionEnquiryStatus | ''; label: string }> = [
  { value: '', label: 'All Enquiries' },
  { value: 'NEW', label: 'New' },
  { value: 'CONTACTED', label: 'Contacted' },
  { value: 'FOLLOW_UP', label: 'Follow Up' },
  { value: 'CLOSED', label: 'Closed' },
];

export const AdminAdmissionEnquiriesPage: React.FC = () => {
  const [enquiries, setEnquiries] = useState<AdmissionEnquiryAdmin[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    page_size: 15,
    total_items: 0,
    total_pages: 0,
    has_next: false,
    has_prev: false,
  });

  const [statusFilter, setStatusFilter] = useState<AdmissionEnquiryStatus | ''>('');
  const [searchInput, setSearchInput] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionId, setActionId] = useState<string | null>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<AdmissionEnquiryAdmin | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const deleteInFlightRef = useRef(false);

  const loadEnquiries = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminEnquiryService.listEnquiries({
        page,
        page_size: 15,
        status: statusFilter,
        search: searchTerm || undefined,
      });
      setEnquiries(data.items);
      setMeta(data.meta);
      setNoteDrafts((prev) => {
        const next: Record<string, string> = {};
        for (const item of data.items) {
          next[item.id] = prev[item.id] ?? item.admin_notes ?? '';
        }
        return next;
      });
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to load admission enquiries.'));
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, searchTerm]);

  useEffect(() => {
    loadEnquiries();
  }, [loadEnquiries]);

  const handleStatusChange = async (
    enquiry: AdmissionEnquiryAdmin,
    nextStatus: AdmissionEnquiryStatus
  ) => {
    setActionId(enquiry.id);
    setError(null);
    try {
      const updated = await adminEnquiryService.updateEnquiry(enquiry.id, {
        status: nextStatus,
      });
      setEnquiries((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      setToastMessage(`Marked "${enquiry.student_name}" as ${STATUS_BADGE_MAP[nextStatus].label}.`);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to update enquiry status.'));
    } finally {
      setActionId(null);
    }
  };

  const handleSaveNotes = async (enquiry: AdmissionEnquiryAdmin) => {
    setActionId(enquiry.id);
    setError(null);
    try {
      const updated = await adminEnquiryService.updateEnquiry(enquiry.id, {
        admin_notes: noteDrafts[enquiry.id] ?? '',
      });
      setEnquiries((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      setToastMessage(`Saved follow-up notes for "${enquiry.student_name}".`);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to save follow-up notes.'));
    } finally {
      setActionId(null);
    }
  };

  const openDeleteModal = (enquiry: AdmissionEnquiryAdmin) => {
    if (deleteInFlightRef.current) return;
    setDeleteError(null);
    setDeleteTarget(enquiry);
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
    try {
      await adminEnquiryService.deleteEnquiry(deleteTarget.id);
      setDeleteTarget(null);
      setToastMessage('Admission enquiry deleted permanently.');
      await loadEnquiries();
    } catch (err) {
      setDeleteError(extractErrorMessage(err, 'Unable to delete admission enquiry.'));
    } finally {
      deleteInFlightRef.current = false;
      setIsDeleting(false);
      setActionId(null);
    }
  };

  return (
    <div className="space-y-6 w-full min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 flex-1">
          <h2 className="font-serif text-2xl font-bold text-slate-900">Admission Enquiries</h2>
          <p className="text-sm text-slate-600">
            Review parent enquiries submitted from the website, update follow-up status, and manage
            office notes.
          </p>
        </div>
        <button
          type="button"
          onClick={loadEnquiries}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold disabled:opacity-50 shrink-0"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800 flex flex-wrap items-center justify-between gap-3">
          <span>{error}</span>
          <button
            type="button"
            onClick={loadEnquiries}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-700 text-white text-xs font-semibold hover:bg-rose-800"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </button>
        </div>
      )}

      {/* Search & Status Filters */}
      <div className="w-full min-w-0 bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setSearchTerm(searchInput.trim());
          }}
          className="flex flex-col sm:flex-row gap-2.5 w-full min-w-0"
        >
          <div className="relative flex-1 min-w-0">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by parent name, student name, mobile, email, or class..."
              className="w-full min-w-0 pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
            />
          </div>
          <button
            type="submit"
            className="w-full sm:w-auto px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold shadow-sm transition-colors shrink-0"
          >
            Search
          </button>
        </form>

        <div className="flex flex-wrap gap-2 w-full min-w-0">
          {FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.value || 'ALL'}
              type="button"
              onClick={() => {
                setPage(1);
                setStatusFilter(opt.value);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                statusFilter === opt.value
                  ? 'bg-orange-600 text-white border-orange-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-orange-50 hover:text-orange-700'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Enquiry Cards */}
      {loading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-8 shadow-sm">
          <LoadingSpinner label="Loading admission enquiries..." />
        </div>
      ) : enquiries.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500 shadow-sm">
          No admission enquiries match the selected filter.
        </div>
      ) : (
        <div className="space-y-4">
          {enquiries.map((enquiry) => {
            const busy = actionId === enquiry.id;
            const badge = STATUS_BADGE_MAP[enquiry.status];
            const draftNote = noteDrafts[enquiry.id] ?? '';
            const notesChanged = draftNote.trim() !== (enquiry.admin_notes || '').trim();

            return (
              <article
                key={enquiry.id}
                className="w-full min-w-0 bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3 border-b border-slate-100 pb-3 min-w-0">
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold border max-w-full break-words ${badge.classes}`}
                      >
                        {badge.label}
                      </span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-ivory-100 text-navy-900 border border-amber-200 max-w-full break-words">
                        <GraduationCap className="h-3.5 w-3.5 text-orange-600 shrink-0" />
                        <span>
                          {enquiry.seeking_class} • {enquiry.academic_year}
                        </span>
                      </span>
                    </div>
                    <h3 className="font-serif text-lg font-bold text-navy-950 break-words">
                      Student: {enquiry.student_name}
                    </h3>
                  </div>

                  <div className="w-full lg:w-auto min-w-0 max-w-full flex flex-wrap items-center lg:justify-end gap-2">
                    {enquiry.status !== 'CONTACTED' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleStatusChange(enquiry, 'CONTACTED')}
                        className="min-h-[34px] max-w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold text-center whitespace-normal disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                        <span>Mark Contacted</span>
                      </button>
                    )}
                    {enquiry.status !== 'FOLLOW_UP' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleStatusChange(enquiry, 'FOLLOW_UP')}
                        className="min-h-[34px] max-w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold text-center whitespace-normal disabled:opacity-50"
                      >
                        <Clock className="h-3.5 w-3.5 shrink-0" />
                        <span>Follow Up</span>
                      </button>
                    )}
                    {enquiry.status !== 'CLOSED' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleStatusChange(enquiry, 'CLOSED')}
                        className="min-h-[34px] max-w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold text-center whitespace-normal disabled:opacity-50"
                      >
                        <span>Close</span>
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => openDeleteModal(enquiry)}
                      title="Delete enquiry"
                      aria-label={`Delete enquiry for ${enquiry.student_name}`}
                      className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center p-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 disabled:opacity-50 shrink-0"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs sm:text-sm">
                  <div className="flex items-start gap-2 min-w-0">
                    <User className="h-4 w-4 text-orange-600 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        Parent / Guardian
                      </p>
                      <p className="font-semibold text-slate-900 break-words">
                        {enquiry.parent_name}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2 min-w-0">
                    <Phone className="h-4 w-4 text-orange-600 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        Mobile Number
                      </p>
                      <a
                        href={`tel:${enquiry.mobile_number}`}
                        className="font-semibold text-navy-900 hover:text-orange-700 break-all"
                      >
                        {enquiry.mobile_number}
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-2 min-w-0">
                    <Mail className="h-4 w-4 text-orange-600 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        Email Address
                      </p>
                      {enquiry.email ? (
                        <a
                          href={`mailto:${enquiry.email}`}
                          className="font-medium text-navy-900 hover:text-orange-700 break-all"
                        >
                          {enquiry.email}
                        </a>
                      ) : (
                        <span className="text-slate-400">Not provided</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-start gap-2 min-w-0">
                    <Clock className="h-4 w-4 text-orange-600 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        Submitted
                      </p>
                      <p className="font-medium text-slate-700">
                        {formatDateTime(enquiry.created_at)}
                      </p>
                      {enquiry.contacted_at && (
                        <p className="text-[11px] text-emerald-700 mt-0.5">
                          Contacted {formatDateTime(enquiry.contacted_at)}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {enquiry.message && (
                  <div className="rounded-lg bg-ivory-50 border border-amber-100 p-3 text-xs sm:text-sm text-slate-700 flex items-start gap-2 min-w-0">
                    <MessageSquare className="h-4 w-4 text-orange-600 shrink-0 mt-0.5" />
                    <p className="min-w-0 flex-1 whitespace-pre-line break-words">
                      {enquiry.message}
                    </p>
                  </div>
                )}

                {/* Office Follow-Up Notes */}
                <div className="flex flex-col sm:flex-row gap-2 pt-1 min-w-0">
                  <input
                    type="text"
                    value={draftNote}
                    onChange={(e) =>
                      setNoteDrafts((prev) => ({ ...prev, [enquiry.id]: e.target.value }))
                    }
                    maxLength={2000}
                    placeholder="Add office follow-up notes..."
                    className="w-full sm:flex-1 min-w-0 px-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                  />
                  <button
                    type="button"
                    disabled={busy || !notesChanged}
                    onClick={() => handleSaveNotes(enquiry)}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed shrink-0 transition-colors"
                  >
                    <Save className="h-3.5 w-3.5" />
                    Save Notes
                  </button>
                </div>
              </article>
            );
          })}

          <PaginationControls meta={meta} onPageChange={setPage} />
        </div>
      )}

      <DeleteConfirmModal
        isOpen={deleteTarget !== null}
        heading="Delete Admission Enquiry?"
        itemTitle={
          deleteTarget
            ? `${deleteTarget.student_name} (Parent: ${deleteTarget.parent_name})`
            : ''
        }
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
