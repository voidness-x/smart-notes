import type { Metadata } from "next";
import { getUser } from "@/auth/server";
import { prisma } from "@/db/prisma";
import { ensureUserRecord, serializeDatesArray } from "@/lib/helpers";
import type { NotebookItem, NoteItem, UserSummary } from "@/lib/types";
import Header from "@/components/ui/Header";
import { SidebarProvider } from "@/components/ui/sidebar";
import AppSidebar from "@/components/ui/AppSidebar";
import NoteProvider from "@/providers/NoteProvider";

export const metadata: Metadata = {
  title: "Support",
  description: "Get help with Smart Notes",
};

export default async function SupportLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getUser();
  let userProfile: UserSummary | null = null;
  let initialNotes: NoteItem[] = [];
  let initialNotebooks: NotebookItem[] = [];

  if (user) {
    try {
      const [profileResult, notesResult, notebooksResult] = await Promise.all([
        prisma.user.findUnique({
          where: { id: user.id },
          select: {
            id: true,
            email: true,
            name: true,
            avatarUrl: true,
            role: true,
          },
        }),
        prisma.note.findMany({
          where: {
            OR: [
              { authorId: user.id },
              { collaborators: { some: { id: user.id } } },
            ],
          },
          orderBy: [{ pinned: "desc" }, { updatedAt: "desc" }],
        }),
        prisma.notebook.findMany({
          where: { authorId: user.id },
          orderBy: { name: "asc" },
          select: {
            id: true,
            name: true,
            color: true,
            _count: { select: { notes: true } },
          },
        }),
      ]);

      userProfile =
        profileResult ??
        (user.email ? await ensureUserRecord(user.id, user.email) : null);
      initialNotes = serializeDatesArray(notesResult);
      initialNotebooks = notebooksResult;
    } catch {
      userProfile = null;
      initialNotes = [];
      initialNotebooks = [];
    }
  }

  return (
    <NoteProvider
      initialNotes={initialNotes}
      initialNotebooks={initialNotebooks}
      userId={user?.id ?? null}
    >
      <SidebarProvider>
        <div className="mr-[-1px]">
          <AppSidebar isLoggedIn={Boolean(user)} />
        </div>
        <div className="flex min-h-screen w-full flex-col overflow-hidden">
          <Header userProfile={userProfile} />
          <main className="flex flex-1 flex-col px-4 pt-8 xl:px-8">
            {children}
          </main>
        </div>
      </SidebarProvider>
    </NoteProvider>
  );
}
