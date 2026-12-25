"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Send, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  createReviewAction,
  deleteReviewAction,
  replyToReviewAction,
} from "@/actions/reviews";
import { formatShortDate } from "@/lib/utils";
import type { ReviewItem, UserSummary } from "@/lib/types";
import { Button } from "./button";
import { Input } from "./input";
import { Label } from "./label";
import { Textarea } from "./textarea";

type Props = {
  reviews: ReviewItem[];
  userReview: ReviewItem | null;
  user: UserSummary | null;
};

export default function ReviewPageClient({ reviews, userReview, user }: Props) {
  const router = useRouter();
  const [rating, setRating] = useState(userReview?.rating || 0);
  const [hovered, setHovered] = useState(0);
  const [comment, setComment] = useState(userReview?.comment || "");
  const [submitting, setSubmitting] = useState(false);
  const [replyText, setReplyText] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const isStaff = user?.role === "supervisor" || user?.role === "admin";

  const handleSubmit = async () => {
    if (!user) {
      router.push("/login");
      return;
    }
    if (rating === 0) {
      toast.error("Please select a star rating");
      return;
    }
    setSubmitting(true);
    const res = await createReviewAction(rating, comment.trim() || undefined);
    setSubmitting(false);
    if (res.errorMessage) toast.error(res.errorMessage);
    else {
      toast.success(userReview ? "Review updated" : "Thank you for your review!");
      router.refresh();
    }
  };

  const handleReply = async (reviewId: string) => {
    const text = replyText[reviewId]?.trim();
    if (!text) return;
    setBusyId(reviewId);
    const res = await replyToReviewAction(reviewId, text);
    setBusyId(null);
    if (res.errorMessage) toast.error(res.errorMessage);
    else {
      setReplyText((prev) => ({ ...prev, [reviewId]: "" }));
      toast.success("Reply posted");
      router.refresh();
    }
  };

  const handleDelete = async (reviewId: string) => {
    setBusyId(reviewId);
    const res = await deleteReviewAction(reviewId);
    setBusyId(null);
    if (res.errorMessage) toast.error(res.errorMessage);
    else {
      toast.success("Review deleted");
      router.refresh();
    }
  };

  return (
    <div className="mx-auto w-full max-w-3xl space-y-8 px-4 py-10">
      <div className="space-y-4 rounded-xl border p-6">
        <h1 className="text-2xl font-bold">Reviews</h1>
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              onMouseEnter={() => setHovered(star)}
              onMouseLeave={() => setHovered(0)}
              onClick={() => setRating(star)}
              aria-label={`Rate ${star} stars`}
            >
              <Star
                className={`size-6 ${
                  star <= (hovered || rating)
                    ? "fill-amber-400 text-amber-400"
                    : "text-muted-foreground"
                }`}
              />
            </button>
          ))}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="review-comment">Comment (optional)</Label>
          <Textarea
            id="review-comment"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share your experience with Smart Notes..."
            rows={3}
          />
        </div>
        <Button onClick={() => void handleSubmit()} disabled={submitting}>
          {submitting && <Loader2 className="mr-2 size-4 animate-spin" />}
          {userReview ? "Update Review" : "Submit Review"}
        </Button>
      </div>

      <div className="space-y-4">
        {reviews.map((review) => (
          <div key={review.id} className="space-y-3 rounded-xl border p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-medium">{review.user.name || review.user.email}</p>
                <div className="mt-0.5 flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className={`size-3.5 ${
                        s <= review.rating
                          ? "fill-amber-400 text-amber-400"
                          : "text-muted-foreground/40"
                      }`}
                    />
                  ))}
                  <span className="text-muted-foreground ml-2 text-xs">
                    {formatShortDate(review.createdAt)}
                  </span>
                </div>
              </div>
              {isStaff && (
                <Button
                  size="icon"
                  variant="ghost"
                  disabled={busyId === review.id}
                  onClick={() => void handleDelete(review.id)}
                  aria-label="Delete review"
                >
                  <Trash2 className="text-destructive size-4" />
                </Button>
              )}
            </div>

            {review.comment && <p className="text-sm">{review.comment}</p>}

            {review.replies.length > 0 && (
              <div className="space-y-2 border-l-2 pl-4">
                {review.replies.map((reply) => (
                  <div key={reply.id} className="text-xs">
                    <span className="font-semibold">
                      {reply.user.name || reply.user.email}:
                    </span>{" "}
                    {reply.comment}
                  </div>
                ))}
              </div>
            )}

            {user && (
              <div className="flex gap-2 pt-1">
                <Input
                  placeholder="Write a reply..."
                  value={replyText[review.id] || ""}
                  onChange={(e) =>
                    setReplyText((prev) => ({ ...prev, [review.id]: e.target.value }))
                  }
                  className="h-8 text-xs"
                />
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busyId === review.id}
                  onClick={() => void handleReply(review.id)}
                >
                  <Send className="size-3.5" />
                </Button>
              </div>
            )}
          </div>
        ))}
        {reviews.length === 0 && (
          <p className="text-muted-foreground text-center text-sm">No reviews yet.</p>
        )}
      </div>
    </div>
  );
}
