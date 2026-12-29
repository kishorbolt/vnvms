import React, { useEffect, useId, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, GraduationCap, Loader2, Send, X } from 'lucide-react';
import { SCHOOL_INFO } from '../../constants/schoolInfo';
import { publicEnquiryService } from '../../services/publicEnquiryService';
import { extractErrorMessage } from '../../utils/format';
import { SchoolEmblem } from '../common/SchoolEmblem';

const CLASS_OPTIONS = [
  'LKG',
  'UKG',
  'Class I',
  'Class II',
  'Class III',
  'Class IV',
  'Class V',
  'Class VI',
  'Class VII',
  'Class VIII',
  'Class IX',
  'Class X',
  'Class XI',
  'Class XII',
] as const;

interface AdmissionEnquiryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AdmissionEnquiryModal: React.FC<AdmissionEnquiryModalProps> = ({
  isOpen,
  onClose,
}) => {
  const titleId = useId();
  const subtitleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const firstInputRef = useRef<HTMLInputElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const submitInFlightRef = useRef(false);

  const [parentName, setParentName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [email, setEmail] = useState('');
  const [studentName, setStudentName] = useState('');
  const [seekingClass, setSeekingClass] = useState('');
  const [message, setMessage] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      if (submitted) {
        closeButtonRef.current?.focus();
      } else {
        firstInputRef.current?.focus();
      }
    }, 20);

    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus();
    };
  }, [isOpen, submitted]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (!submitting) {
          event.preventDefault();
          onClose();
        }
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
  }, [isOpen, submitting, onClose]);

  const resetFormState = () => {
    setParentName('');
    setMobileNumber('');
    setEmail('');
    setStudentName('');
    setSeekingClass('');
    setMessage('');
    setError(null);
    setSubmitted(false);
  };

  const handleClose = () => {
    if (submitting || submitInFlightRef.current) return;
    resetFormState();
    onClose();
  };

  const handleFieldFocus = (e: React.FocusEvent<HTMLElement>) => {
    const target = e.currentTarget;
    window.setTimeout(() => {
      target.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }, 120);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || submitInFlightRef.current) return;

    const cleanParent = parentName.trim();
    const cleanMobile = mobileNumber.trim();
    const cleanEmail = email.trim();
    const cleanStudent = studentName.trim();
    const cleanMessage = message.trim();

    if (cleanParent.length < 2) {
      setError('Please enter the parent or guardian name (at least 2 characters).');
      return;
    }
    const mobileDigits = cleanMobile.replace(/\D/g, '');
    if (mobileDigits.length < 10 || mobileDigits.length > 15) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (cleanEmail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address or leave it blank.');
      return;
    }
    if (cleanStudent.length < 2) {
      setError('Please enter the student name (at least 2 characters).');
      return;
    }
    if (!seekingClass) {
      setError('Please select the class seeking admission.');
      return;
    }

    setError(null);
    setSubmitting(true);
    submitInFlightRef.current = true;

    try {
      await publicEnquiryService.submitEnquiry({
        parent_name: cleanParent,
        mobile_number: cleanMobile,
        email: cleanEmail || undefined,
        student_name: cleanStudent,
        seeking_class: seekingClass,
        academic_year: '2027-2028',
        message: cleanMessage || undefined,
      });
      setSubmitted(true);
    } catch (err) {
      setError(
        extractErrorMessage(
          err,
          'Unable to submit your admission enquiry right now. Please try again.'
        )
      );
    } finally {
      submitInFlightRef.current = false;
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/50 backdrop-blur-[2px] p-3 sm:p-5 transition-opacity duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={subtitleId}
      onClick={handleClose}
    >
      <div
        ref={dialogRef}
        className="w-full max-w-xl max-h-[92dvh] bg-white rounded-2xl border border-amber-200/80 border-t-4 border-t-orange-500 shadow-2xl overflow-hidden flex flex-col transform transition-all duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Branded Header */}
        <div className="px-4 sm:px-6 py-4 bg-ivory-100/90 border-b border-amber-200/70 flex items-start justify-between gap-3 shrink-0">
          <div className="flex items-start gap-3 min-w-0">
            <div className="bg-white rounded-xl p-1 border border-amber-200/80 shadow-2xs shrink-0 mt-0.5">
              <SchoolEmblem className="h-9 w-9 sm:h-10 sm:w-10" />
            </div>
            <div className="min-w-0 space-y-1">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-amber-100 to-orange-100 border border-orange-200 text-navy-950 text-[11px] font-bold tracking-wide">
                <GraduationCap className="h-3.5 w-3.5 text-orange-600 shrink-0" aria-hidden="true" />
                <span>Admissions Open 2027–2028</span>
              </div>
              <h2
                id={titleId}
                className="font-serif text-lg sm:text-xl font-bold text-navy-950 leading-tight"
              >
                Admission Enquiry
              </h2>
              <p id={subtitleId} className="text-xs sm:text-sm text-slate-600 break-words">
                Start Your Child&apos;s Journey With {SCHOOL_INFO.shortName}
              </p>
            </div>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            disabled={submitting}
            onClick={handleClose}
            aria-label="Close admission enquiry dialog"
            className="h-10 w-10 rounded-xl border border-amber-200/80 bg-white text-slate-600 hover:text-navy-950 hover:bg-orange-50 hover:border-orange-300 flex items-center justify-center shrink-0 transition-colors disabled:opacity-50"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        {submitted ? (
          <div className="p-6 sm:p-8 text-center space-y-4 overflow-y-auto flex-1">
            <div className="h-14 w-14 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
            </div>
            <div className="space-y-2 max-w-md mx-auto">
              <h3 className="font-serif text-xl sm:text-2xl font-bold text-navy-950">
                Thank You for Your Enquiry!
              </h3>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Our school team has received your admission enquiry.
              </p>
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={handleClose}
                className="min-h-[44px] inline-flex items-center justify-center px-6 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold shadow-sm transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col">
            <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4">
              {error && (
                <div
                  role="alert"
                  className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-3 flex items-start gap-2.5 text-xs sm:text-sm text-rose-800"
                >
                  <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
                  <span className="break-words min-w-0">{error}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="min-w-0">
                  <label
                    htmlFor="enquiry-parent-name"
                    className="block text-xs sm:text-sm font-semibold text-slate-700 mb-1"
                  >
                    Parent / Guardian Name <span className="text-rose-600">*</span>
                  </label>
                  <input
                    ref={firstInputRef}
                    id="enquiry-parent-name"
                    type="text"
                    required
                    maxLength={150}
                    value={parentName}
                    onChange={(e) => setParentName(e.target.value)}
                    onFocus={handleFieldFocus}
                    placeholder="Enter parent or guardian name"
                    className="w-full min-w-0 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                  />
                </div>

                <div className="min-w-0">
                  <label
                    htmlFor="enquiry-mobile"
                    className="block text-xs sm:text-sm font-semibold text-slate-700 mb-1"
                  >
                    Mobile Number <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="enquiry-mobile"
                    type="tel"
                    inputMode="tel"
                    required
                    maxLength={20}
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value)}
                    onFocus={handleFieldFocus}
                    placeholder="10-digit mobile number"
                    className="w-full min-w-0 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                  />
                </div>

                <div className="min-w-0">
                  <label
                    htmlFor="enquiry-student-name"
                    className="block text-xs sm:text-sm font-semibold text-slate-700 mb-1"
                  >
                    Student Name <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="enquiry-student-name"
                    type="text"
                    required
                    maxLength={150}
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    onFocus={handleFieldFocus}
                    placeholder="Enter student full name"
                    className="w-full min-w-0 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                  />
                </div>

                <div className="min-w-0">
                  <label
                    htmlFor="enquiry-seeking-class"
                    className="block text-xs sm:text-sm font-semibold text-slate-700 mb-1"
                  >
                    Class Seeking Admission <span className="text-rose-600">*</span>
                  </label>
                  <select
                    id="enquiry-seeking-class"
                    required
                    value={seekingClass}
                    onChange={(e) => setSeekingClass(e.target.value)}
                    onFocus={handleFieldFocus}
                    className="w-full min-w-0 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                  >
                    <option value="">Select class...</option>
                    {CLASS_OPTIONS.map((cls) => (
                      <option key={cls} value={cls}>
                        {cls}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2 min-w-0">
                  <label
                    htmlFor="enquiry-email"
                    className="block text-xs sm:text-sm font-semibold text-slate-700 mb-1"
                  >
                    Email Address <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <input
                    id="enquiry-email"
                    type="email"
                    maxLength={255}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onFocus={handleFieldFocus}
                    placeholder="parent@example.com"
                    className="w-full min-w-0 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                  />
                </div>

                <div className="sm:col-span-2 min-w-0">
                  <label
                    htmlFor="enquiry-message"
                    className="block text-xs sm:text-sm font-semibold text-slate-700 mb-1"
                  >
                    Additional Message <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <textarea
                    id="enquiry-message"
                    rows={3}
                    maxLength={1500}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    onFocus={handleFieldFocus}
                    placeholder="Any questions regarding admissions, transport, or curriculum..."
                    className="w-full min-w-0 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 resize-y"
                  />
                </div>
              </div>
            </div>

            <div className="px-4 sm:px-6 py-3.5 bg-ivory-50 border-t border-slate-200 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 shrink-0">
              <button
                type="button"
                disabled={submitting}
                onClick={handleClose}
                className="min-h-[44px] inline-flex items-center justify-center px-5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold shadow-sm transition-colors disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" aria-hidden="true" />
                    Submit Enquiry
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
