import { getUser } from "@/auth/server";
import { getReviewsAction, getUserReviewAction } from "@/actions/reviews";
import ReviewPageClient from "@/components/ui/ReviewPageClient";
import PageHeader from "@/components/ui/PageHeader";
import { ensureUserRecord } from "@/lib/helpers";
import { prisma } from "@/db/prisma";
import { redirect } from "next/navigation";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Reviews",
};

export const dynamic = "force-dynamic";

export default async function ReviewsPage() {
  const user = await getUser();

  const [reviewsResult, reviewResult, profile] = await Promise.all([
    getReviewsAction(),
    user ? getUserReviewAction() : Promise.resolve({ errorMessage: null, review: null }),
    user
      ? prisma.user.findUnique({
          where: { id: user.id },
          select: { id: true, email: true, name: true, avatarUrl: true, role: true, blocked: true },
        })
      : Promise.resolve(null),
  ]);

  if (profile?.blocked) redirect("/blocked");

  let userProfile = profile;
  if (user && !userProfile && user.email) {
    try {
      userProfile = await ensureUserRecord(user.id, user.email);
    } catch {
      userProfile = null;
    }
  }

  return (
    <div className="bg-background min-h-screen">
      <PageHeader backHref={user ? "/notes" : "/"} backLabel={user ? "Back to Notes" : "Back Home"} />
      <ReviewPageClient
        reviews={reviewsResult.reviews}
        userReview={reviewResult.review}
        user={userProfile}
      />
    </div>
  );
}
