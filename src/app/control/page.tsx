import { getUser } from "@/auth/server";
import { getReviewsAction } from "@/actions/reviews";
import {
  getAllSupportTicketsAction,
  getTicketStatsAction,
} from "@/actions/support";
import { getAllUsersAction } from "@/actions/users";
import { prisma } from "@/db/prisma";
import { redirect } from "next/navigation";
import ControlHeader from "@/components/ui/ControlHeader";
import ControlPageClient from "@/components/ui/ControlPageClient";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Control Panel",
};

export const dynamic = "force-dynamic";

export default async function ControlPage() {
  const user = await getUser();
  if (!user) redirect("/login");

  const userProfile = await prisma.user.findUnique({
    where: { id: user.id },
    select: {
      id: true,
      email: true,
      name: true,
      avatarUrl: true,
      role: true,
      blocked: true,
    },
  });

  if (!userProfile) redirect("/login");
  if (userProfile.blocked) redirect("/blocked");
  if (userProfile.role !== "admin" && userProfile.role !== "supervisor") {
    redirect("/notes");
  }

  const [usersResult, ticketsResult, statsResult, reviewsResult] =
    await Promise.all([
      getAllUsersAction(),
      getAllSupportTicketsAction(),
      getTicketStatsAction(),
      getReviewsAction(),
    ]);

  const serverNowMs = new Date().getTime();

  return (
    <>
      <ControlHeader user={userProfile} />
      <main className="flex flex-1 flex-col px-4 pt-6 sm:px-6 sm:pt-8 lg:px-8">
        <ControlPageClient
          users={usersResult.users}
          tickets={ticketsResult.tickets}
          stats={statsResult.stats}
          reviews={reviewsResult.reviews}
          userRole={userProfile.role}
          currentUserId={user.id}
          serverNowMs={serverNowMs}
        />
      </main>
    </>
  );
}
