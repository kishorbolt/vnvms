import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Image as ImageIcon,
  RefreshCw,
  Save,
  Send,
  Trash2,
} from 'lucide-react';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { adminNoticeService } from '../../services/adminNoticeService';
import { MediaAsset, NoticeCategory, NoticeStatus } from '../../types/api';
import {
  extractErrorMessage,
  formatFileSize,
  resolveMediaUrl,
  toDatetimeLocalInput,
} from '../../utils/format';

const VISIBILITY_PRESETS = [1, 3, 7, 15, 30, 60] as const;
const MAX_FEATURED_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_IMAGE_EXTENSIONS = /\.(jpe?g|png|webp)$/i;

export const AdminNoticeEditorPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const navigate = useNavigate();

  const [categories, setCategories] = useState<NoticeCategory[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [publishedAt, setPublishedAt] = useState('');
  const [visibilityMode, setVisibilityMode] = useState<string>('no_expiry');
  const [expiresAt, setExpiresAt] = useState('');
  const [isPinned, setIsPinned] = useState(false);
  const [isFeatured, setIsFeatured] = useState(false);

  const [existingImage, setExistingImage] = useState<MediaAsset | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [previewImgError, setPreviewImgError] = useState(false);

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);

  const loadInitial = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const cats = await adminNoticeService.getAdminCategories();
      setCategories(cats);
      if (!isEditing && cats.length > 0) {
        setCategoryId((prev) => prev || cats[0].id);
      }

      if (id) {
        const notice = await adminNoticeService.getAdminNoticeById(id);
        setTitle(notice.title);
        setDescription(notice.description);
        setCategoryId(notice.category.id);
        setVideoUrl(notice.video_url || '');
        setPublishedAt(toDatetimeLocalInput(notice.published_at));
        if (
          notice.visibility_duration_days &&
          VISIBILITY_PRESETS.includes(notice.visibility_duration_days as (typeof VISIBILITY_PRESETS)[number])
        ) {
          setVisibilityMode(String(notice.visibility_duration_days));
          setExpiresAt('');
        } else if (notice.expires_at) {
          setVisibilityMode('custom');
          setExpiresAt(toDatetimeLocalInput(notice.expires_at));
        } else {
          setVisibilityMode('no_expiry');
          setExpiresAt('');
        }
        setIsPinned(notice.is_pinned);
        setIsFeatured(notice.is_featured);
        setExistingImage(notice.featured_image || null);
        setPreviewImgError(false);
      }
    } catch (err) {
      setLoadError(extractErrorMessage(err, 'Failed to load notice editor data.'));
    } finally {
      setLoading(false);
    }
  }, [id, isEditing]);

  useEffect(() => {
    loadInitial();
  }, [loadInitial]);

  useEffect(() => {
    if (!imageFile) {
      setImagePreviewUrl(null);
      return;
    }
    setPreviewImgError(false);
    const objectUrl = URL.createObjectURL(imageFile);
    setImagePreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [imageFile]);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    e.target.value = '';
    if (!file) return;

    const validType =
      ALLOWED_IMAGE_MIME_TYPES.has(file.type.toLowerCase()) ||
      ALLOWED_IMAGE_EXTENSIONS.test(file.name);
    if (!validType) {
      setError('Unsupported image format. Please select a JPG, JPEG, PNG, or WebP image.');
      return;
    }
    if (file.size > MAX_FEATURED_IMAGE_BYTES) {
      setError('Featured image exceeds the 5 MB limit. Please select a smaller image.');
      return;
    }

    setError(null);
    setImageFile(file);
    setRemoveImage(false);
  };

  const handleSave = async (targetStatus: NoticeStatus) => {
    setError(null);
    if (title.trim().length < 3) {
      setError('Notice title must be at least 3 characters.');
      return;
    }
    if (description.trim().length < 10) {
      setError('Notice description must be at least 10 characters.');
      return;
    }
    if (!categoryId) {
      setError('Please select a notice category.');
      return;
    }
    if (visibilityMode === 'custom') {
      if (!expiresAt) {
        setError('Please choose a custom expiry date & time, or select No Expiry.');
        return;
      }
      if (publishedAt && new Date(expiresAt) <= new Date(publishedAt)) {
        setError('Expiry date must be after the publication date.');
        return;
      }
      if (!publishedAt && targetStatus === 'PUBLISHED' && new Date(expiresAt) <= new Date()) {
        setError('Expiry date must be in the future when publishing immediately.');
        return;
      }
    }

    setSubmitting(true);
    setUploadProgress(0);

    try {
      const isNoExpiry = visibilityMode === 'no_expiry';
      const isCustomExpiry = visibilityMode === 'custom';
      const presetDays =
        !isNoExpiry && !isCustomExpiry ? Number(visibilityMode) : undefined;

      const payload = {
        title: title.trim(),
        description: description.trim(),
        category_id: categoryId,
        status: targetStatus,
        video_url: videoUrl.trim(),
        published_at: publishedAt || undefined,
        expires_at: isCustomExpiry ? expiresAt : undefined,
        visibility_duration_days: presetDays,
        no_expiry: isNoExpiry,
        is_pinned: isPinned,
        is_featured: isFeatured,
        featured_image: imageFile,
        remove_featured_image: removeImage,
      };

      if (isEditing && id) {
        await adminNoticeService.updateNotice(id, payload, setUploadProgress);
      } else {
        await adminNoticeService.createNotice(payload, setUploadProgress);
      }
      navigate('/admin/notices', { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to save notice. Please check your inputs.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading notice editor..." />;

  if (loadError) {
    return (
      <div className="max-w-4xl mx-auto space-y-4">
        <Link
          to="/admin/notices"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy-700 hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Notices
        </Link>
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-6 text-center space-y-3">
          <AlertCircle className="h-7 w-7 text-rose-600 mx-auto" />
          <p className="text-sm font-semibold text-rose-900">{loadError}</p>
          <button
            type="button"
            onClick={loadInitial}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-rose-700 text-white text-xs font-semibold hover:bg-rose-800"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </button>
        </div>
      </div>
    );
  }

  const displayedImage = imagePreviewUrl || (!removeImage ? resolveMediaUrl(existingImage?.public_url) : null);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <Link
            to="/admin/notices"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy-700 hover:underline mb-1"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Notices
          </Link>
          <h2 className="font-serif text-2xl font-bold text-slate-900">
            {isEditing ? 'Edit Notice' : 'Create New Notice'}
          </h2>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 flex items-start gap-2.5 text-sm text-rose-800">
          <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSave('PUBLISHED');
        }}
        className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="md:col-span-2">
            <label htmlFor="notice-title" className="block text-sm font-semibold text-slate-700 mb-1.5">
              Notice Title *
            </label>
            <input
              id="notice-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Half-Yearly Examination Timetable Released"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-navy-700"
            />
          </div>

          <div>
            <label htmlFor="notice-category" className="block text-sm font-semibold text-slate-700 mb-1.5">
              Category *
            </label>
            <select
              id="notice-category"
              required
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-navy-700"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="notice-video" className="block text-sm font-semibold text-slate-700 mb-1.5">
              Video URL (Optional)
            </label>
            <input
              id="notice-video"
              type="url"
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-navy-700"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="notice-description" className="block text-sm font-semibold text-slate-700 mb-1.5">
              Notice Description *
            </label>
            <textarea
              id="notice-description"
              required
              rows={6}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Write the complete announcement details for parents, students, and faculty..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-navy-700"
            />
          </div>

          <div>
            <label htmlFor="notice-published-at" className="block text-sm font-semibold text-slate-700 mb-1.5">
              Announcement / Publication Date (Optional)
            </label>
            <input
              id="notice-published-at"
              type="datetime-local"
              value={publishedAt}
              onChange={(e) => setPublishedAt(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
            />
            <p className="text-xs text-slate-500 mt-1">
              Optional announcement or start date (defaults to current time when published).
            </p>
          </div>

          <div>
            <label htmlFor="notice-visibility-mode" className="block text-sm font-semibold text-slate-700 mb-1.5">
              Visibility Duration / Expiry
            </label>
            <select
              id="notice-visibility-mode"
              value={visibilityMode}
              onChange={(e) => setVisibilityMode(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-navy-700"
            >
              <option value="no_expiry">No Expiry (Remain Active Indefinitely)</option>
              {VISIBILITY_PRESETS.map((days) => (
                <option key={days} value={String(days)}>
                  {days} {days === 1 ? 'Day' : 'Days'}
                </option>
              ))}
              <option value="custom">Custom Expiry Date &amp; Time</option>
            </select>
            {visibilityMode === 'custom' && (
              <input
                id="notice-expires-at"
                type="datetime-local"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                aria-label="Custom expiry date and time"
                className="w-full mt-2 px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            )}
          </div>
        </div>

        {/* Featured Image Upload */}
        <div className="pt-4 border-t border-slate-200 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="featured-image-input" className="block text-sm font-semibold text-slate-800">
              Featured Image <span className="text-slate-500 font-normal">(Optional)</span>
            </label>
            <span className="text-xs font-medium text-slate-500">
              JPG, JPEG, PNG, WebP • Max 5 MB
            </span>
          </div>

          {!displayedImage ? (
            <label
              htmlFor="featured-image-input"
              className="group flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-amber-300/90 bg-ivory-50/70 px-6 py-8 text-center cursor-pointer hover:border-orange-500 hover:bg-orange-50/50 transition-colors"
            >
              <div className="h-12 w-12 rounded-xl bg-white border border-amber-200 shadow-xs text-orange-600 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                <ImageIcon className="h-6 w-6" />
              </div>
              <p className="text-sm font-semibold text-navy-950">
                Click to upload a featured announcement image
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Supports JPG, JPEG, PNG, and WebP up to 5 MB
              </p>
            </label>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-ivory-50/50 overflow-hidden shadow-xs">
              <div className="bg-slate-100/80 flex items-center justify-center max-h-72 overflow-hidden">
                {previewImgError ? (
                  <div className="w-full h-48 flex items-center justify-center text-xs text-slate-500">
                    Image preview unavailable
                  </div>
                ) : (
                  <img
                    src={displayedImage}
                    alt="Featured notice preview"
                    onError={() => setPreviewImgError(true)}
                    className="w-full max-h-72 object-contain"
                  />
                )}
              </div>

              <div className="px-4 py-3 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 truncate">
                    {imageFile ? imageFile.name : existingImage?.original_filename || 'Featured Image'}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {formatFileSize(imageFile ? imageFile.size : existingImage?.file_size || 0)}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <label
                    htmlFor="featured-image-input"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-200 bg-ivory-50 hover:bg-orange-50 hover:border-orange-300 text-xs font-semibold text-navy-900 cursor-pointer transition-colors"
                  >
                    <ImageIcon className="h-3.5 w-3.5 text-orange-600" />
                    Replace Image
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setImageFile(null);
                      setRemoveImage(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-700 transition-colors"
                    title="Remove featured image"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                </div>
              </div>
            </div>
          )}

          <input
            id="featured-image-input"
            type="file"
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={handleImageSelect}
          />
        </div>

        {/* Options */}
        <div className="flex flex-wrap gap-6 pt-2 border-t border-slate-200">
          <label className="inline-flex items-center gap-2.5 text-sm font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={isPinned}
              onChange={(e) => setIsPinned(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-navy-800"
            />
            Pin this notice to the top of the Notice Board
          </label>

          <label className="inline-flex items-center gap-2.5 text-sm font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-navy-800"
            />
            Feature on school homepage highlights
          </label>
        </div>

        {/* Upload Progress */}
        {submitting && uploadProgress > 0 && (
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-slate-600">
              <span>Uploading and saving notice...</span>
              <span>{uploadProgress}%</span>
            </div>
            <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
              <div
                className="bg-navy-700 h-2 transition-all duration-150"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          </div>
        )}

        {/* Submit Actions */}
        <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-slate-200">
          <button
            type="button"
            disabled={submitting}
            onClick={() => handleSave('DRAFT')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            Save as Draft
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold disabled:opacity-50 shadow-sm transition-colors"
          >
            <Send className="h-4 w-4" />
            {submitting ? 'Publishing...' : 'Publish Notice'}
          </button>
        </div>
      </form>
    </div>
  );
};
