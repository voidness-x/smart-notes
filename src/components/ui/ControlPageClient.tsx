"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Search, Ticket, Users } from "lucide-react";
import { toast } from "sonner";
import { assignTicketAction, updateTicketStatusAction } from "@/actions/support";
import {
  blockUserAction,
  demoteFromAdminAction,
  promoteToAdminAction,
  unblockUserAction,
} from "@/actions/users";
import { formatShortDate } from "@/lib/utils";
import type { AdminUserItem, SupportTicketItem, TicketStatItem } from "@/lib/types";
import { Button } from "./button";
import { Input } from "./input";
import { Textarea } from "./textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./dialog";

type Props = {
  users: AdminUserItem[];
  tickets: SupportTicketItem[];
  stats: TicketStatItem[];
  userRole: string;
  currentUserId: string;
};

export default function ControlPageClient({
  users,
  tickets,
  stats,
  userRole,
  currentUserId,
}: Props) {
  const router = useRouter();
  const isSupervisor = userRole === "supervisor";
  const [section, setSection] = useState<"users" | "tickets">("users");
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [solutionText, setSolutionText] = useState<Record<string, string>>({});
  const [openTicket, setOpenTicket] = useState<string | null>(null);

  const q = query.trim().toLowerCase();
  const filteredUsers = users.filter(
    (u) =>
      !q ||
      u.email.toLowerCase().includes(q) ||
      (u.name?.toLowerCase().includes(q) ?? false) ||
      u.id.toLowerCase().includes(q),
  );
  const filteredTickets = tickets.filter(
    (t) =>
      !q ||
      t.title.toLowerCase().includes(q) ||
      t.email.toLowerCase().includes(q) ||
      t.description.toLowerCase().includes(q),
  );

  const runUserAction = async (
    id: string,
    fn: (uid: string) => Promise<{ errorMessage: string | null }>,
    okText: string,
  ) => {
    setBusyId(id);
    const res = await fn(id);
    setBusyId(null);
    if (res.errorMessage) toast.error(res.errorMessage);
    else {
      toast.success(okText);
      router.refresh();
    }
  };

  const handleAssign = async (id: string) => {
    setBusyId(id);
    const res = await assignTicketAction(id);
    setBusyId(null);
    if (res.errorMessage) toast.error(res.errorMessage);
    else {
      toast.success("Ticket assigned to you");
      router.refresh();
    }
  };

  const handleComplete = async (id: string) => {
    setBusyId(id);
    const res = await updateTicketStatusAction(id, "complete", solutionText[id] || "");
    setBusyId(null);
    if (res.errorMessage) toast.error(res.errorMessage);
    else {
      setOpenTicket(null);
      toast.success("Ticket marked complete");
      router.refresh();
    }
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <Button
            variant={section === "users" ? "default" : "outline"}
            onClick={() => setSection("users")}
            className="gap-1.5"
          >
            <Users className="size-4" />
            Users ({users.length})
          </Button>
          <Button
            variant={section === "tickets" ? "default" : "outline"}
            onClick={() => setSection("tickets")}
            className="gap-1.5"
          >
            <Ticket className="size-4" />
            Tickets ({tickets.length})
          </Button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="text-muted-foreground absolute left-2.5 top-2.5 size-4" />
          <Input
            placeholder={section === "users" ? "Search users..." : "Search tickets..."}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-8"
          />
        </div>
      </div>

      {section === "users" ? (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/50 border-b text-xs uppercase">
              <tr>
                <th className="p-3">User</th>
                <th className="p-3">Role</th>
                <th className="p-3">Status</th>
                <th className="p-3">Joined</th>
                {isSupervisor && <th className="p-3 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y">
              {filteredUsers.map((u) => (
                <tr key={u.id} className="hover:bg-muted/20">
                  <td className="p-3">
                    <div className="font-medium">{u.name || "—"}</div>
                    <div className="text-muted-foreground text-xs">{u.email}</div>
                  </td>
                  <td className="p-3 capitalize">{u.role}</td>
                  <td className="p-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs ${
                        u.blocked
                          ? "bg-red-500/10 text-red-500"
                          : "bg-emerald-500/10 text-emerald-500"
                      }`}
                    >
                      {u.blocked ? "Blocked" : "Active"}
                    </span>
                  </td>
                  <td className="text-muted-foreground p-3 text-xs">
                    {formatShortDate(u.createdAt)}
                  </td>
                  {isSupervisor && (
                    <td className="p-3 text-right">
                      {u.id !== currentUserId && u.role !== "supervisor" && (
                        <div className="flex justify-end gap-1.5">
                          {u.role === "admin" ? (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={busyId === u.id}
                              onClick={() =>
                                void runUserAction(u.id, demoteFromAdminAction, "User demoted")
                              }
                            >
                              Demote
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={busyId === u.id}
                              onClick={() =>
                                void runUserAction(u.id, promoteToAdminAction, "Promoted to admin")
                              }
                            >
                              Make Admin
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant={u.blocked ? "secondary" : "destructive"}
                            disabled={busyId === u.id}
                            onClick={() =>
                              void runUserAction(
                                u.id,
                                u.blocked ? unblockUserAction : blockUserAction,
                                u.blocked ? "User unblocked" : "User blocked",
                              )
                            }
                          >
                            {busyId === u.id ? (
                              <Loader2 className="size-3.5 animate-spin" />
                            ) : u.blocked ? (
                              "Unblock"
                            ) : (
                              "Block"
                            )}
                          </Button>
                        </div>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="space-y-6">
          {stats.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-3">
              {stats.map((s, i) => (
                <div key={i} className="rounded-lg border p-4">
                  <p className="text-muted-foreground text-xs">
                    {s.handler?.name || s.handler?.email || "Unknown"}
                  </p>
                  <p className="mt-1 text-2xl font-bold">{s.count}</p>
                  <p className="text-muted-foreground text-xs">Resolved tickets</p>
                </div>
              ))}
            </div>
          )}

          <div className="space-y-3">
            {filteredTickets.map((ticket) => (
              <div key={ticket.id} className="space-y-2 rounded-lg border p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold">{ticket.title}</h3>
                    <p className="text-muted-foreground text-xs">
                      {ticket.email} · {formatShortDate(ticket.createdAt)}
                    </p>
                  </div>
                  <span className="bg-muted rounded-full px-2.5 py-0.5 text-xs capitalize">
                    {ticket.status.replace("_", " ")}
                  </span>
                </div>
                <p className="text-sm">{ticket.description}</p>
                {ticket.solution && (
                  <p className="bg-muted/40 rounded p-2 text-xs">
                    <span className="font-semibold">Solution:</span> {ticket.solution}
                  </p>
                )}
                {ticket.status !== "complete" && (
                  <div className="flex gap-2 pt-2">
                    {ticket.status === "sent" && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busyId === ticket.id}
                        onClick={() => void handleAssign(ticket.id)}
                      >
                        Claim Ticket
                      </Button>
                    )}
                    <Dialog
                      open={openTicket === ticket.id}
                      onOpenChange={(open) => setOpenTicket(open ? ticket.id : null)}
                    >
                      <DialogTrigger asChild>
                        <Button size="sm">Resolve</Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Resolve Ticket</DialogTitle>
                          <DialogDescription>{ticket.title}</DialogDescription>
                        </DialogHeader>
                        <Textarea
                          placeholder="Write your reply / solution..."
                          rows={4}
                          value={solutionText[ticket.id] || ""}
                          onChange={(e) =>
                            setSolutionText((prev) => ({
                              ...prev,
                              [ticket.id]: e.target.value,
                            }))
                          }
                        />
                        <Button
                          onClick={() => void handleComplete(ticket.id)}
                          disabled={busyId === ticket.id}
                        >
                          {busyId === ticket.id ? (
                            <Loader2 className="size-4 animate-spin" />
                          ) : (
                            "Mark Complete"
                          )}
                        </Button>
                      </DialogContent>
                    </Dialog>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
