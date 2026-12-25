import { getUser } from "@/auth/server";
import { getMySupportTicketsAction } from "@/actions/support";
import { ensureUserRecord } from "@/lib/helpers";
import { prisma } from "@/db/prisma";
import { redirect } from "next/navigation";
import SupportPageClient from "@/components/ui/SupportPageClient";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Support",
};

export const dynamic = "force-dynamic";

export default async function SupportPage() {
  const user = await getUser();

  const [profile, ticketsResult] = await Promise.all([
    user
      ? prisma.user.findUnique({
          where: { id: user.id },
          select: { id: true, email: true, name: true, blocked: true },
        })
      : Promise.resolve(null),
    user
      ? getMySupportTicketsAction()
      : Promise.resolve({ errorMessage: null, tickets: [] }),
  ]);

  if (profile?.blocked) redirect("/blocked");

  let userProfile: { id: string; email: string; name: string | null } | null = profile;
  if (user && !userProfile && user.email) {
    try {
      userProfile = await ensureUserRecord(user.id, user.email);
    } catch {
      userProfile = null;
    }
  }

  return <SupportPageClient user={userProfile} tickets={ticketsResult.tickets} />;
}
