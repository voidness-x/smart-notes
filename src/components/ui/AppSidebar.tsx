import Link from "next/link";
import { getUser } from "@/auth/server";
import { prisma } from "@/db/prisma";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
} from "@/components/ui/sidebar";
import type { NotebookItem, NoteItem } from "@/lib/types";
import SidebarGroupContent from "./SidebarGroupContent";
import ReviewButton from "./ReviewButton";
import SupportButton from "./SupportButton";

export default async function AppSidebar() {
  const user = await getUser();
  let notes: NoteItem[] = [];
  let notebooks: NotebookItem[] = [];

  if (user) {
    try {
      const [fetchedNotes, fetchedNotebooks] = await Promise.all([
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
      notes = fetchedNotes;
      notebooks = fetchedNotebooks;
    } catch {
      notes = [];
      notebooks = [];
    }
  }

  return (
    <Sidebar className="border-r">
      <SidebarContent className="custom-scrollbar">
        <SidebarGroup>
          <SidebarGroupLabel className="mb-2 mt-2 text-lg">
            {user ? (
              "Your Notes"
            ) : (
              <p>
                <Link href="/login" className="underline">
                  Login
                </Link>{" "}
                to see your notes
              </p>
            )}
          </SidebarGroupLabel>
          {user && <SidebarGroupContent notes={notes} notebooks={notebooks} />}
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SupportButton />
        <ReviewButton />
      </SidebarFooter>
    </Sidebar>
  );
}
