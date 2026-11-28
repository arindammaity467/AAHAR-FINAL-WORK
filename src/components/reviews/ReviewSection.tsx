import { useState, type FormEvent } from 'react';
import { CheckCircle2, Star } from 'lucide-react';
import { motion } from 'motion/react';
import { useCart } from '../../context/CartContext.tsx';
import { formatDate } from '../../utils/formatters.ts';
import {
  calculateAverageRating,
  validateReviewInput,
  type ReviewFormInput,
} from '../../utils/reviewHelpers.ts';
import { Card } from '../ui/Card.tsx';
import { Input, Select, Textarea } from '../ui/Input.tsx';
import { Button } from '../ui/Button.tsx';

interface ReviewSectionProps {
  dishId?: string;
  dishName?: string;
}

const reviewCardVariants = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0 },
};

const reviewGridVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.06 } },
};

export function ReviewSection({ dishId, dishName }: ReviewSectionProps) {
  const { menuItems, reviews, addReview } = useCart();
  const [showForm, setShowForm] = useState(false);
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);

  const [form, setForm] = useState<ReviewFormInput>({
    guestName: '',
    neighborhood: '',
    dishId: dishId || 'general',
    rating: 5,
    title: '',
    comment: '',
    visitContext: 'Dinner Service',
  });
  const [errors, setErrors] = useState<
    Partial<Record<keyof ReviewFormInput, string>>
  >({});

  const visibleReviews = dishId
    ? reviews.filter((r) => r.dishId === dishId)
    : reviews.slice(0, 6);

  const ratingSummary = calculateAverageRating(
    dishId && visibleReviews.length > 0 ? visibleReviews : reviews,
  );

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const validationErrors = validateReviewInput(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    setErrors({});
    const created = addReview({
      ...form,
      dishId: dishId || form.dishId,
    });
    setSubmittedNotice(
      `Thank you, ${created.guestName}. Your review has been published.`,
    );
    setForm({
      guestName: '',
      neighborhood: '',
      dishId: dishId || 'general',
      rating: 5,
      title: '',
      comment: '',
      visitContext: 'Dinner Service',
    });
    setShowForm(false);
  };

  return (
    <section
      aria-label="Guest Reviews"
      className="py-16 lg:py-20 bg-forest-inset border-y border-forest-border"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10 pb-6 border-b border-forest-border">
          <div>
            <p className="type-caption font-medium text-accent-copper mb-2">
              Guest Voices &amp; Impressions
            </p>
            <h2 className="type-heading-1 font-medium tracking-[-0.01em] text-ink text-balance">
              {dishName ? `Reviews for ${dishName}` : 'Dining Room Reviews'}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <div className="flex items-center gap-2 text-sm text-ink">
              <Star
                aria-hidden="true"
                className="w-4 h-4 fill-accent-copper text-accent-copper"
              />
              <span className="font-semibold tabular-nums">
                {ratingSummary.average.toFixed(1)} / 5.0
              </span>
              <span aria-hidden="true" className="text-ink-subtle">
                ·
              </span>
              <span className="text-ink-muted tabular-nums">
                {ratingSummary.count}{' '}
                {ratingSummary.count === 1 ? 'Review' : 'Reviews'}
              </span>
            </div>

            <Button
              variant={showForm ? 'secondary' : 'primary'}
              size="sm"
              onClick={() => {
                setShowForm((prev) => !prev);
                setSubmittedNotice(null);
              }}
            >
              {showForm ? 'Close Review Form' : 'Write a Review'}
            </Button>
          </div>
        </div>

        {submittedNotice && (
          <div className="mb-8 flex items-center gap-3 rounded-xl border border-accent-copper/40 bg-forest px-4 py-3.5 text-sm text-ink">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-accent-copper" />
            <span>{submittedNotice}</span>
          </div>
        )}

        {showForm && (
          <Card className="p-6 sm:p-8 mb-10 bg-forest">
            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h3 className="type-heading-2 font-medium text-ink">
                  Share Your Dining Experience
                </h3>
                <div className="flex items-center gap-1.5">
                  <span className="type-caption text-ink-muted mr-2">Rating:</span>
                  {[1, 2, 3, 4, 5].map((starValue) => (
                    <button
                      key={starValue}
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({ ...prev, rating: starValue }))
                      }
                      aria-label={`Rate ${starValue} stars`}
                      className="p-1 cursor-pointer transition-transform hover:scale-110"
                    >
                      <Star
                        className={`w-5 h-5 ${
                          starValue <= form.rating
                            ? 'fill-accent-copper text-accent-copper'
                            : 'text-forest-border'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
              {errors.rating && (
                <p className="type-caption text-red-300">{errors.rating}</p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Input
                  id="review-guest-name"
                  label="Your Name"
                  placeholder="Soumyajit Mukherjee"
                  value={form.guestName}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, guestName: e.target.value }))
                  }
                  error={errors.guestName}
                />
                <Input
                  id="review-neighborhood"
                  label="Neighborhood / City"
                  placeholder="Salt Lake, Kolkata"
                  value={form.neighborhood}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      neighborhood: e.target.value,
                    }))
                  }
                />
                {!dishId ? (
                  <Select
                    id="review-dish"
                    label="Dish or Experience"
                    value={form.dishId}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, dishId: e.target.value }))
                    }
                  >
                    <option value="general">Evening Dining Experience</option>
                    {menuItems.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </Select>
                ) : (
                  <Select
                    id="review-context"
                    label="Dining Occasion"
                    value={form.visitContext}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        visitContext: e.target.value,
                      }))
                    }
                  >
                    <option value="Dinner Service">Dinner Service</option>
                    <option value="Kolkata Delivery">Kolkata Delivery</option>
                    <option value="Takeaway Order">Takeaway Order</option>
                    <option value="Private Dining Suite">
                      Private Dining Suite
                    </option>
                  </Select>
                )}
              </div>

              <Input
                id="review-title"
                label="Review Headline"
                placeholder="Memorable plating and serene ambiance"
                value={form.title}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, title: e.target.value }))
                }
                error={errors.title}
              />

              <Textarea
                id="review-comment"
                label="Your Review"
                rows={3}
                placeholder="Share notes on flavors, presentation, pacing, or hospitality..."
                value={form.comment}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, comment: e.target.value }))
                }
                error={errors.comment}
              />

              <div className="pt-1 flex justify-end">
                <Button type="submit" variant="primary" size="md">
                  Publish Review
                </Button>
              </div>
            </form>
          </Card>
        )}

        {visibleReviews.length === 0 ? (
          <div className="bg-forest border border-forest-border rounded-xl p-8 text-center">
            <p className="type-body-small text-ink-muted mb-4">
              Be the first guest to share a tasting note for {dishName}.
            </p>
            {!showForm && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setShowForm(true)}
              >
                Write First Review
              </Button>
            )}
          </div>
        ) : (
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.1 }}
            variants={reviewGridVariants}
            className="grid grid-cols-1 md:grid-cols-2 gap-6"
          >
            {visibleReviews.map((rev) => (
              <motion.article
                key={rev.id}
                variants={reviewCardVariants}
                className="bg-forest-soft border border-forest-border rounded-xl p-6 flex flex-col justify-between space-y-4 shadow-sm"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div
                      className="flex items-center gap-1"
                      aria-label={`${rev.rating} out of 5 stars`}
                    >
                      {Array.from({ length: 5 }).map((_, idx) => (
                        <Star
                          key={idx}
                          className={`w-3.5 h-3.5 ${
                            idx < rev.rating
                              ? 'fill-accent-copper text-accent-copper'
                              : 'text-forest-border'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="type-caption text-ink-subtle tabular-nums">
                      {formatDate(rev.createdAt)}
                    </span>
                  </div>

                  <h3 className="type-heading-3 font-medium text-ink">
                    {rev.title}
                  </h3>

                  <p className="type-body-small text-ink-muted">
                    &ldquo;{rev.comment}&rdquo;
                  </p>
                </div>

                <div className="pt-4 border-t border-forest-border flex flex-wrap items-center justify-between gap-2 type-caption text-ink-subtle">
                  <div>
                    <span className="font-medium text-ink">
                      {rev.guestName}
                    </span>
                    <span aria-hidden="true"> · </span>
                    <span>{rev.neighborhood}</span>
                  </div>
                  <span className="text-accent-mint font-medium">
                    {rev.dishName}
                  </span>
                </div>
              </motion.article>
            ))}
          </motion.div>
        )}
      </div>
    </section>
  );
}
