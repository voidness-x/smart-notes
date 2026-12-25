"use server";

import { getUser } from "@/auth/server";
import { prisma } from "@/db/prisma";
import {
  requireAuth,
  requireRole,
  safeError,
  serializeDates,
  serializeDatesArray,
  validate,
} from "@/lib/helpers";
import { isValidUUID, sanitizeHTML } from "@/lib/security";
import { commentSchema, ratingSchema } from "@/lib/validation";

const userSelect = { id: true, email: true, name: true, avatarUrl: true };

export const createReviewAction = async (rating: number, comment?: string) => {
  try {
    const user = await requireAuth();
    const validRating = validate(ratingSchema, rating);
    const validComment = comment ? sanitizeHTML(validate(commentSchema, comment)) : null;

    const existing = await prisma.review.findFirst({
      where: { userId: user.id },
      select: { id: true },
    });

    const review = existing
      ? await prisma.review.update({
          where: { id: existing.id },
          data: { rating: validRating, comment: validComment },
          include: { user: { select: userSelect } },
        })
      : await prisma.review.create({
          data: { userId: user.id, rating: validRating, comment: validComment },
          include: { user: { select: userSelect } },
        });

    return { errorMessage: null, review: serializeDates(review) };
  } catch (error) {
    return { ...safeError(error, "Failed to save review."), review: null };
  }
};

export const getReviewsAction = async () => {
  try {
    const reviews = await prisma.review.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: userSelect },
        replies: {
          include: { user: { select: userSelect } },
          orderBy: { createdAt: "asc" },
        },
      },
    });
    return {
      errorMessage: null,
      reviews: reviews.map((review) => ({
        ...serializeDates(review),
        replies: serializeDatesArray(review.replies),
      })),
    };
  } catch (error) {
    return { ...safeError(error, "Failed to load reviews."), reviews: [] };
  }
};

export const getUserReviewAction = async () => {
  try {
    const user = await getUser();
    if (!user) return { errorMessage: null, review: null };

    const review = await prisma.review.findFirst({
      where: { userId: user.id },
      include: {
        user: { select: userSelect },
        replies: {
          include: { user: { select: userSelect } },
          orderBy: { createdAt: "asc" },
        },
      },
    });
    return {
      errorMessage: null,
      review: review
        ? { ...serializeDates(review), replies: serializeDatesArray(review.replies) }
        : null,
    };
  } catch (error) {
    return { ...safeError(error), review: null };
  }
};

export const replyToReviewAction = async (reviewId: string, comment: string) => {
  try {
    const user = await requireAuth();
    if (!isValidUUID(reviewId)) throw new Error("Review not found");
    const sanitizedComment = sanitizeHTML(validate(commentSchema, comment));

    const review = await prisma.review.findUnique({
      where: { id: reviewId },
      select: { id: true },
    });
    if (!review) throw new Error("Review not found");

    const reply = await prisma.reviewReply.create({
      data: { reviewId, userId: user.id, comment: sanitizedComment },
      include: { user: { select: userSelect } },
    });
    return { errorMessage: null, reply: serializeDates(reply) };
  } catch (error) {
    return { ...safeError(error, "Failed to post reply."), reply: null };
  }
};

export const deleteReviewAction = async (reviewId: string) => {
  try {
    await requireRole(["supervisor", "admin"]);
    if (!isValidUUID(reviewId)) throw new Error("Review not found");
    await prisma.review.delete({ where: { id: reviewId } });
    return { errorMessage: null };
  } catch (error) {
    return safeError(error, "Failed to delete review.");
  }
};
