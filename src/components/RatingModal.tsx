import React, { useState } from 'react';
import { Star, X } from 'lucide-react';
import { CatalogProduct, Language, ProductReview } from '../data/catalogData';

interface RatingModalProps {
  product: CatalogProduct | null;
  lang: Language;
  reviews: ProductReview[];
  onClose: () => void;
  onSubmitReview: (review: Omit<ProductReview, 'id' | 'date'>) => Promise<void>;
}

export const RatingModal: React.FC<RatingModalProps> = ({
  product,
  lang,
  reviews,
  onClose,
  onSubmitReview,
}) => {
  const [selectedStars, setSelectedStars] = useState<number>(5);
  const [hoverStars, setHoverStars] = useState<number>(0);
  const [author, setAuthor] = useState('');
  const [location, setLocation] = useState('Addis Ababa');
  const [comment, setComment] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState<string | null>(null);

  if (!product) return null;

  const productReviews = reviews.filter((r) => r.productId === product.id);
  const totalCount = product.baseReviewCount + productReviews.length;
  const avg =
    (product.baseRating * product.baseReviewCount +
      productReviews.reduce((s, r) => s + r.rating, 0)) /
    totalCount;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!author.trim()) return;
    setSubmissionError(null);
    setIsSubmitting(true);
    try {
      await onSubmitReview({
        productId: product.id,
        author: author.trim(),
        location: location.trim() || 'Addis Ababa',
        rating: selectedStars,
        comment: comment.trim(),
      });
      setSubmitted(true);
      setAuthor('');
      setComment('');
      setTimeout(() => {
        setSubmitted(false);
      }, 4000);
    } catch (error) {
      setSubmissionError(
        error instanceof Error ? error.message : 'Could not submit this review. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Product Rating and Reviews"
    >
      <div className="w-full max-w-2xl bg-[#F7F5F0] dark:bg-[#221914] border border-[#E2DDD5] dark:border-[#3E3026] shadow-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#E2DDD5] dark:border-[#3E3026] p-6">
          <div>
            <div className="text-xs font-mono uppercase tracking-wider text-[#66625C] dark:text-[#C5B6A2]">
              {lang === 'en' ? 'Client Rating & Feedback' : 'የደንበኞች ደረጃ እና አስተያየት'}
            </div>
            <h3 className="mt-1 font-serif text-2xl font-medium text-[#181818] dark:text-[#F4EDE2]">
              {lang === 'en' ? product.titleEn : product.titleAm}
            </h3>
            <div className="mt-2 flex items-center gap-2">
              <div className="flex items-center gap-0.5">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star
                    key={s}
                    className={`w-4 h-4 ${
                      s <= Math.round(avg)
                        ? 'fill-[#C49A6C] text-[#C49A6C]'
                        : 'text-[#D6D0C5] dark:text-[#4E3E31]'
                    }`}
                  />
                ))}
              </div>
              <span className="font-mono text-sm font-medium tabular-nums text-[#181818] dark:text-[#F4EDE2]">
                {avg.toFixed(1)} / 5.0
              </span>
              <span className="text-xs text-[#66625C] dark:text-[#C5B6A2]">
                ({totalCount} ratings)
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-[#66625C] dark:text-[#C5B6A2] hover:text-[#181818] dark:hover:text-[#F4EDE2] cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Submit Rating Form */}
        <form
          onSubmit={handleSubmit}
          className="border-b border-[#E2DDD5] dark:border-[#3E3026] bg-[#EFECE6]/55 dark:bg-[#1B1410] p-6"
        >
          <div className="text-xs font-semibold uppercase tracking-wider text-[#181818] dark:text-[#F4EDE2]">
            {lang === 'en' ? 'Rate This Architectural Design' : 'ለዚህ ዲዛይን ደረጃ ይስጡ'}
          </div>

          <div className="mt-3 flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((star) => {
              const active = star <= (hoverStars || selectedStars);
              return (
                <button
                  key={star}
                  type="button"
                  onMouseEnter={() => setHoverStars(star)}
                  onMouseLeave={() => setHoverStars(0)}
                  onClick={() => setSelectedStars(star)}
                  className="p-1 transition-transform hover:scale-110 cursor-pointer"
                  aria-label={`Give ${star} stars`}
                >
                  <Star
                    className={`w-7 h-7 transition-colors ${
                      active
                        ? 'fill-[#C49A6C] text-[#C49A6C]'
                        : 'text-[#CFC8BC] dark:text-[#4E3E31]'
                    }`}
                  />
                </button>
              );
            })}
            <span className="ml-2 font-mono text-sm text-[#66625C] dark:text-[#C5B6A2]">
              {selectedStars} / 5 {lang === 'en' ? 'Stars' : 'ኮከብ'}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#66625C] dark:text-[#C5B6A2] mb-1">
                {lang === 'en' ? 'Your Name *' : 'ስምዎ *'}
              </label>
              <input
                type="text"
                required
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="e.g. Abebe Kebede"
                className="w-full border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#2A201A] px-3 py-2 text-sm text-[#181818] dark:text-[#F4EDE2] focus:outline-none focus:border-[#181818] dark:focus:border-[#C49A6C]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#66625C] dark:text-[#C5B6A2] mb-1">
                {lang === 'en' ? 'Neighborhood / City' : 'አካባቢ / ከተማ'}
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Bole, Addis Ababa"
                className="w-full border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#2A201A] px-3 py-2 text-sm text-[#181818] dark:text-[#F4EDE2] focus:outline-none focus:border-[#181818] dark:focus:border-[#C49A6C]"
              />
            </div>
          </div>

          <div className="mt-3">
            <label className="block text-xs text-[#66625C] dark:text-[#C5B6A2] mb-1">
              {lang === 'en' ? 'Review Note (Optional)' : 'አስተያየት (አማራጭ)'}
            </label>
            <textarea
              rows={2}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={
                lang === 'en'
                  ? 'Share thoughts on layout proportions, oak niche lighting, or finish quality...'
                  : 'ስለ ዲዛይኑ፣ የኦክ መብራት ወይም ጥራት ያለዎትን ሃሳብ ያጋሩ...'
              }
              className="w-full border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#2A201A] px-3 py-2 text-sm text-[#181818] dark:text-[#F4EDE2] focus:outline-none focus:border-[#181818] dark:focus:border-[#C49A6C]"
            />
          </div>

          <div className="mt-4 flex items-center justify-between gap-4">
            <button
              type="submit"
              disabled={isSubmitting}
              className="bg-[#181818] dark:bg-[#C49A6C] px-5 py-2.5 text-xs font-medium tracking-wide text-[#F7F5F0] dark:text-[#1B1410] hover:bg-[#C49A6C] dark:hover:bg-[#F4EDE2] hover:text-[#181818] transition-colors cursor-pointer disabled:opacity-60"
            >
              {lang === 'en'
                ? isSubmitting
                  ? 'Submitting...'
                  : 'Submit Rating'
                : isSubmitting
                  ? 'በመላክ ላይ...'
                  : 'ደረጃውን ይላኩ'}
            </button>
            {submitted && (
              <span className="text-xs font-medium text-[#181818] dark:text-[#F4EDE2]">
                {lang === 'en'
                  ? 'Thank you — your review is awaiting approval.'
                  : 'እናመሰግናለን — ግምገማዎ ማረጋገጫ እየጠበቀ ነው።'}
              </span>
            )}
            {submissionError && (
              <span role="alert" className="text-xs text-red-700 dark:text-red-300">
                {submissionError}
              </span>
            )}
          </div>
        </form>

        {/* Existing Reviews List */}
        <div className="p-6 space-y-4">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#66625C] dark:text-[#C5B6A2]">
            {lang === 'en' ? 'Recent Client Reviews' : 'የደንበኞች አስተያየቶች'}
          </div>
          {productReviews.length === 0 ? (
            <p className="text-sm text-[#66625C] dark:text-[#C5B6A2]">
              {lang === 'en'
                ? 'Be the first to leave a detailed note on this configuration.'
                : 'ለዚህ ዲዛይን የመጀመሪያውን አስተያየት ይስጡ።'}
            </p>
          ) : (
            <div className="divide-y divide-[#E2DDD5] dark:divide-[#3E3026]">
              {productReviews.map((rev) => (
                <div key={rev.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between">
                    <div className="text-sm font-medium text-[#181818] dark:text-[#F4EDE2]">
                      {rev.author}{' '}
                      <span className="text-xs font-normal text-[#66625C] dark:text-[#C5B6A2]">
                        · {rev.location}
                      </span>
                    </div>
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`w-3.5 h-3.5 ${
                            s <= rev.rating
                              ? 'fill-[#C49A6C] text-[#C49A6C]'
                              : 'text-[#D6D0C5] dark:text-[#4E3E31]'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  {rev.comment && (
                    <p className="mt-1.5 text-sm text-[#66625C] dark:text-[#C5B6A2]">
                      {rev.comment}
                    </p>
                  )}
                  <div className="mt-1 font-mono text-[11px] text-[#66625C] dark:text-[#A99A86]">
                    {rev.date}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
