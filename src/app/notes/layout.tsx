import { redirect } from "next/navigation";
import { v4 as uuidv4 } from "uuid";
import { getUser } from "@/auth/server";
import { prisma } from "@/db/prisma";
import { ensureUserRecord, serializeDatesArray } from "@/lib/helpers";
import type { NotebookItem, NoteItem, UserSummary } from "@/lib/types";
import Header from "@/components/ui/Header";
import { SidebarProvider } from "@/components/ui/sidebar";
import AppSidebar from "@/components/ui/AppSidebar";
import NoteProvider from "@/providers/NoteProvider";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Notes",
  description:
    "Write, organize into notebooks, collaborate, and ask AI about your notes.",
};

export const dynamic = "force-dynamic";

export default async function NotesLayout({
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
            blocked: true,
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

      if (profileResult?.blocked) {
        redirect("/blocked");
      }

      userProfile =
        profileResult ??
        (user.email ? await ensureUserRecord(user.id, user.email) : null);

      initialNotebooks = notebooksResult;

      if (notesResult.length === 0) {
        const created = await prisma.note.create({
          data: {
            id: uuidv4(),
            authorId: user.id,
            text: "",
            title: "No title",
          },
        });
        initialNotes = serializeDatesArray([created]);
      } else {
        initialNotes = serializeDatesArray(notesResult);
      }
    } catch (error) {
      if (
        typeof error === "object" &&
        error !== null &&
        "digest" in error &&
        typeof (error as { digest?: unknown }).digest === "string" &&
        (error as { digest: string }).digest.startsWith("NEXT_REDIRECT")
      ) {
        throw error;
      }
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
          <main className="flex flex-1 flex-col px-2 pt-6 sm:px-4 sm:pt-8 xl:px-8">
            {children}
          </main>
        </div>
      </SidebarProvider>
    </NoteProvider>
  );
}
