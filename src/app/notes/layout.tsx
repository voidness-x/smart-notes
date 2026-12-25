import "@/styles/globals.css";
import { Toaster } from "sonner";
import Header from "@/components/ui/Header";
import { SidebarProvider } from "@/components/ui/sidebar";
import AppSidebar from "@/components/ui/AppSidebar";
import NoteProvider from "@/providers/NoteProvider";
import { getUser } from "@/auth/server";
import { prisma } from "@/db/prisma";
import { redirect } from "next/navigation";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Notes",
  description: "Write, organize into notebooks, collaborate, and ask AI about your notes.",
};

export const dynamic = "force-dynamic";

export default async function NotesLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getUser();

  if (user) {
    try {
      const userData = await prisma.user.findUnique({
        where: { id: user.id },
        select: { blocked: true },
      });
      if (userData?.blocked) redirect("/blocked");
    } catch {
      // Allow rendering if DB is temporarily unreachable
    }
  }

  return (
    <NoteProvider>
      <SidebarProvider>
        <div className="mr-[-1px]">
          <AppSidebar />
        </div>
        <div className="flex min-h-screen w-full flex-col overflow-hidden">
          <Header />
          <main className="flex flex-1 flex-col px-2 pt-6 sm:px-4 sm:pt-10 xl:px-8">
            {children}
          </main>
        </div>
      </SidebarProvider>
      <Toaster />
    </NoteProvider>
  );
}
