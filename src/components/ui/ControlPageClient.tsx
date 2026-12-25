"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  CheckCircle2,
  ImageIcon,
  Loader2,
  MessageSquare,
  Search,
  Star,
  ThumbsDown,
  ThumbsUp,
  Ticket,
  Trash2,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { deleteReviewAction, replyToReviewAction } from "@/actions/reviews";
import { assignTicketAction } from "@/actions/support";
import {
  blockUserAction,
  demoteFromAdminAction,
  promoteToAdminAction,
  unblockUserAction,
} from "@/actions/users";
import type {
  AdminUserItem,
  ReviewItem,
  SupportTicketItem,
  TicketStatItem,
} from "@/lib/types";
import { formatShortDate } from "@/lib/utils";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "./alert-dialog";
import { Button } from "./button";
import { Input } from "./input";
import { Textarea } from "./textarea";
import TicketDetailDialog from "./TicketDetailDialog";

type Props = {
  users: AdminUserItem[];
  tickets: SupportTicketItem[];
  stats: TicketStatItem[];
  reviews: ReviewItem[];
  userRole: string;
  currentUserId: string;
  serverNowMs: number;
};

type ConfirmState = {
  title: string;
  description: string;
  actionLabel: string;
  destructive?: boolean;
  onConfirm: () => Promise<void>;
};

const TICKET_STATUS_FILTERS = [
  { key: "all", label: "All" },
  { key: "sent", label: "Open" },
  { key: "being_processed", label: "In Progress" },
  { key: "complete", label: "Complete" },
] as const;

const PRIORITY_FILTERS = ["all", "urgent", "high", "normal", "low"] as const;
const ROLE_FILTERS = ["all", "user", "admin", "supervisor"] as const;
const USER_STATUS_FILTERS = ["all", "active", "blocked"] as const;

export default function ControlPageClient({
  users,
  tickets,
  stats,
  reviews,
  userRole,
  currentUserId,
  serverNowMs,
}: Props) {
  const router = useRouter();
  const isSupervisor = userRole === "supervisor";

  const [section, setSection] = useState<"tickets" | "users" | "reviews">(
    "tickets",
  );
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [userStatusFilter, setUserStatusFilter] = useState<string>("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [openReplyId, setOpenReplyId] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);

  const selectedTicket = useMemo(
    () => tickets.find((t) => t.id === selectedTicketId) ?? null,
    [tickets, selectedTicketId],
  );

  // KPI metrics
  const kpis = useMemo(() => {
    const blockedCount = users.filter((u) => u.blocked).length;
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    const active7d = users.filter((u) => {
      if (!u.lastActiveAt) return false;
      const ts = new Date(u.lastActiveAt).getTime();
      return !Number.isNaN(ts) && serverNowMs - ts <= sevenDaysMs;
    }).length;
    const openTickets = tickets.filter((t) => t.status !== "complete");
    const urgentOpen = openTickets.filter((t) => t.priority === "urgent").length;
    const completeCount = tickets.length - openTickets.length;
    const resolutionRate =
      tickets.length > 0 ? Math.round((completeCount / tickets.length) * 100) : 100;
    const avgRating =
      reviews.length > 0
        ? (
            reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
          ).toFixed(1)
        : "—";

    return {
      totalUsers: users.length,
      blockedCount,
      active7d,
      openTicketsCount: openTickets.length,
      urgentOpen,
      resolutionRate,
      avgRating,
    };
  }, [users, tickets, reviews, serverNowMs]);

  const starDistribution = useMemo(() => {
    const counts = [5, 4, 3, 2, 1].map((stars) => ({
      stars,
      count: reviews.filter((r) => r.rating === stars).length,
    }));
    return counts;
  }, [reviews]);

  const q = query.trim().toLowerCase();

  const filteredTickets = useMemo(() => {
    return tickets.filter((t) => {
      if (statusFilter !== "all" && t.status !== statusFilter) return false;
      if (priorityFilter !== "all" && t.priority !== priorityFilter) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.email.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
      );
    });
  }, [tickets, statusFilter, priorityFilter, q]);

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      if (roleFilter !== "all" && u.role !== roleFilter) return false;
      if (userStatusFilter === "active" && u.blocked) return false;
      if (userStatusFilter === "blocked" && !u.blocked) return false;
      if (!q) return true;
      return (
        u.email.toLowerCase().includes(q) ||
        (u.name?.toLowerCase().includes(q) ?? false) ||
        u.id.toLowerCase().includes(q)
      );
    });
  }, [users, roleFilter, userStatusFilter, q]);

  const filteredReviews = useMemo(() => {
    if (!q) return reviews;
    return reviews.filter(
      (r) =>
        (r.comment?.toLowerCase().includes(q) ?? false) ||
        r.user.email.toLowerCase().includes(q) ||
        (r.user.name?.toLowerCase().includes(q) ?? false),
    );
  }, [reviews, q]);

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

  const handleQuickClaim = async (ticketId: string) => {
    setBusyId(ticketId);
    const res = await assignTicketAction(ticketId);
    setBusyId(null);
    if (res.errorMessage) toast.error(res.errorMessage);
    else {
      toast.success("Ticket claimed");
      router.refresh();
    }
  };

  const handlePostReply = async (reviewId: string) => {
    const text = (replyDrafts[reviewId] ?? "").trim();
    if (!text) return;
    setBusyId(reviewId);
    const res = await replyToReviewAction(reviewId, text);
    setBusyId(null);
    if (res.errorMessage) {
      toast.error(res.errorMessage);
      return;
    }
    toast.success("Reply posted");
    setReplyDrafts((prev) => ({ ...prev, [reviewId]: "" }));
    setOpenReplyId(null);
    router.refresh();
  };

  const handleDeleteReview = async (reviewId: string) => {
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
    <div className="mx-auto w-full max-w-6xl space-y-6 pb-16">
      {/* KPI strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="bg-card rounded-xl border p-4">
          <div className="text-muted-foreground flex items-center justify-between text-xs">
            <span>Total Users</span>
            <Users className="size-3.5" />
          </div>
          <p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums">
            {kpis.totalUsers}
          </p>
          <p className="text-muted-foreground mt-1 text-xs tabular-nums">
            {kpis.blockedCount} blocked
          </p>
        </div>

        <div className="bg-card rounded-xl border p-4">
          <div className="text-muted-foreground flex items-center justify-between text-xs">
            <span>Active (7d)</span>
            <Activity className="size-3.5" />
          </div>
          <p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums">
            {kpis.active7d}
          </p>
          <p className="text-muted-foreground mt-1 text-xs">
            Recently active accounts
          </p>
        </div>

        <div className="bg-card rounded-xl border p-4">
          <div className="text-muted-foreground flex items-center justify-between text-xs">
            <span>Open Tickets</span>
            <Ticket className="size-3.5" />
          </div>
          <p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums">
            {kpis.openTicketsCount}
          </p>
          <p className="text-muted-foreground mt-1 text-xs tabular-nums">
            {kpis.urgentOpen} urgent
          </p>
        </div>

        <div className="bg-card rounded-xl border p-4">
          <div className="text-muted-foreground flex items-center justify-between text-xs">
            <span>Resolution & Rating</span>
            <CheckCircle2 className="size-3.5" />
          </div>
          <p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums">
            {kpis.resolutionRate}%
          </p>
          <p className="text-muted-foreground mt-1 text-xs tabular-nums">
            Avg review: {kpis.avgRating} / 5 ({reviews.length})
          </p>
        </div>
      </div>

      {/* Tabs & search */}
      <div className="flex flex-col justify-between gap-3 border-b pb-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-1.5">
          <Button
            size="sm"
            variant={section === "tickets" ? "default" : "ghost"}
            onClick={() => setSection("tickets")}
            className="gap-1.5"
          >
            <Ticket className="size-3.5" />
            Tickets
            <span className="opacity-70 tabular-nums">{tickets.length}</span>
          </Button>
          <Button
            size="sm"
            variant={section === "users" ? "default" : "ghost"}
            onClick={() => setSection("users")}
            className="gap-1.5"
          >
            <Users className="size-3.5" />
            Users
            <span className="opacity-70 tabular-nums">{users.length}</span>
          </Button>
          <Button
            size="sm"
            variant={section === "reviews" ? "default" : "ghost"}
            onClick={() => setSection("reviews")}
            className="gap-1.5"
          >
            <Star className="size-3.5" />
            Reviews
            <span className="opacity-70 tabular-nums">{reviews.length}</span>
          </Button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="text-muted-foreground absolute left-2.5 top-2.5 size-4" />
          <Input
            placeholder={
              section === "tickets"
                ? "Search tickets..."
                : section === "users"
                  ? "Search users..."
                  : "Search reviews..."
            }
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-9 pl-8 text-sm"
          />
        </div>
      </div>

      {/* TICKETS TAB */}
      {section === "tickets" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {TICKET_STATUS_FILTERS.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setStatusFilter(f.key)}
                  className={
                    statusFilter === f.key
                      ? "bg-foreground text-background rounded-full px-3 py-1 text-xs font-medium transition-colors"
                      : "bg-muted/50 text-muted-foreground hover:text-foreground rounded-full border px-3 py-1 text-xs font-medium transition-colors"
                  }
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-muted-foreground mr-1 text-xs">
                Priority:
              </span>
              {PRIORITY_FILTERS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPriorityFilter(p)}
                  className={
                    priorityFilter === p
                      ? "bg-foreground text-background rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize transition-colors"
                      : "text-muted-foreground hover:text-foreground rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize transition-colors"
                  }
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {stats.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border p-3">
              <span className="text-muted-foreground mr-1 text-xs font-medium uppercase tracking-wider">
                Leaderboard
              </span>
              {stats.map((s, idx) => (
                <div
                  key={s.handler?.id ?? idx}
                  className="bg-muted/40 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs"
                >
                  <span className="font-medium">
                    {s.handler?.name || s.handler?.email || "Staff"}
                  </span>
                  <span className="text-muted-foreground tabular-nums">
                    {s.count} resolved
                  </span>
                </div>
              ))}
            </div>
          )}

          {filteredTickets.length === 0 ? (
            <div className="rounded-xl border border-dashed p-12 text-center">
              <Ticket className="text-muted-foreground mx-auto size-8" />
              <p className="mt-3 text-sm font-medium">No matching tickets</p>
              <p className="text-muted-foreground mt-1 text-xs">
                Try adjusting your status, priority, or search filters.
              </p>
            </div>
          ) : (
            <div className="grid gap-3">
              {filteredTickets.map((ticket) => (
                <div
                  key={ticket.id}
                  onClick={() => setSelectedTicketId(ticket.id)}
                  className="bg-card hover:border-foreground/40 group cursor-pointer rounded-xl border p-4 transition-colors"
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedTicketId(ticket.id);
                    }
                  }}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate text-sm font-semibold">
                          {ticket.title}
                        </h3>
                        <span className="bg-muted text-foreground rounded-full border px-2 py-0.5 text-[10px] font-medium capitalize">
                          {ticket.category}
                        </span>
                        <span
                          className={
                            ticket.priority === "urgent"
                              ? "bg-foreground text-background rounded-full px-2 py-0.5 text-[10px] font-medium capitalize"
                              : "text-muted-foreground rounded-full border px-2 py-0.5 text-[10px] font-medium capitalize"
                          }
                        >
                          {ticket.priority}
                        </span>
                        {ticket.photoUrl && (
                          <span
                            className="text-muted-foreground inline-flex items-center gap-1 text-[11px]"
                            title="Has screenshot attachment"
                          >
                            <ImageIcon className="size-3" />
                          </span>
                        )}
                      </div>
                      <p className="text-muted-foreground line-clamp-1 text-xs">
                        {ticket.description}
                      </p>
                      <div className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-[11px]">
                        <span>{ticket.email}</span>
                        <span>{formatShortDate(ticket.createdAt)}</span>
                        {ticket.handledBy && (
                          <span>
                            Handler:{" "}
                            <span className="text-foreground font-medium">
                              {ticket.handledBy.name || ticket.handledBy.email}
                            </span>
                          </span>
                        )}
                        {ticket.satisfied !== null && (
                          <span className="text-foreground inline-flex items-center gap-1">
                            {ticket.satisfied ? (
                              <ThumbsUp className="size-3" />
                            ) : (
                              <ThumbsDown className="size-3" />
                            )}
                            {ticket.satisfied ? "Satisfied" : "Not satisfied"}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {ticket.status === "sent" && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busyId === ticket.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleQuickClaim(ticket.id);
                          }}
                        >
                          {busyId === ticket.id ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : (
                            "Claim"
                          )}
                        </Button>
                      )}
                      <span
                        className={
                          ticket.status === "complete"
                            ? "bg-muted text-muted-foreground rounded-full border px-2.5 py-0.5 text-[11px] font-medium"
                            : "bg-foreground text-background rounded-full px-2.5 py-0.5 text-[11px] font-medium"
                        }
                      >
                        {ticket.status === "being_processed"
                          ? "In Progress"
                          : ticket.status === "complete"
                            ? "Complete"
                            : "Open"}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* USERS TAB */}
      {section === "users" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {ROLE_FILTERS.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRoleFilter(r)}
                  className={
                    roleFilter === r
                      ? "bg-foreground text-background rounded-full px-3 py-1 text-xs font-medium capitalize transition-colors"
                      : "bg-muted/50 text-muted-foreground hover:text-foreground rounded-full border px-3 py-1 text-xs font-medium capitalize transition-colors"
                  }
                >
                  {r}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {USER_STATUS_FILTERS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setUserStatusFilter(s)}
                  className={
                    userStatusFilter === s
                      ? "bg-foreground text-background rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize transition-colors"
                      : "text-muted-foreground hover:text-foreground rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize transition-colors"
                  }
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-card overflow-x-auto rounded-xl border">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/40 text-muted-foreground border-b text-[11px] font-medium uppercase tracking-wider">
                <tr>
                  <th className="p-3">User</th>
                  <th className="p-3">Role</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Notes</th>
                  <th className="p-3 text-right">Tickets</th>
                  <th className="p-3">Last Active</th>
                  <th className="p-3">Joined</th>
                  {isSupervisor && <th className="p-3 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y">
                {filteredUsers.map((u) => {
                  const initial = (u.name || u.email).charAt(0).toUpperCase();
                  const canManage =
                    isSupervisor &&
                    u.id !== currentUserId &&
                    u.role !== "supervisor";

                  return (
                    <tr key={u.id} className="hover:bg-muted/20 transition-colors">
                      <td className="p-3">
                        <div className="flex items-center gap-2.5">
                          {u.avatarUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={u.avatarUrl}
                              alt=""
                              className="size-8 shrink-0 rounded-full border object-cover"
                            />
                          ) : (
                            <span className="bg-muted text-foreground flex size-8 shrink-0 items-center justify-center rounded-full border text-xs font-semibold">
                              {initial}
                            </span>
                          )}
                          <div className="min-w-0">
                            <div className="truncate font-medium">
                              {u.name || "Unnamed"}
                            </div>
                            <div className="text-muted-foreground truncate text-xs">
                              {u.email}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="p-3">
                        <span
                          className={
                            u.role === "supervisor"
                              ? "bg-foreground text-background rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize"
                              : "bg-muted text-foreground rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize"
                          }
                        >
                          {u.role}
                        </span>
                      </td>
                      <td className="p-3">
                        <span
                          className={
                            u.blocked
                              ? "bg-foreground text-background rounded-full px-2.5 py-0.5 text-[11px] font-medium"
                              : "text-muted-foreground rounded-full border px-2.5 py-0.5 text-[11px] font-medium"
                          }
                        >
                          {u.blocked ? "Blocked" : "Active"}
                        </span>
                      </td>
                      <td className="p-3 text-right text-xs tabular-nums">
                        {u._count?.notes ?? 0}
                      </td>
                      <td className="p-3 text-right text-xs tabular-nums">
                        {u._count?.supportTickets ?? 0}
                      </td>
                      <td className="text-muted-foreground p-3 text-xs whitespace-nowrap">
                        {u.lastActiveAt ? formatShortDate(u.lastActiveAt) : "—"}
                      </td>
                      <td className="text-muted-foreground p-3 text-xs whitespace-nowrap">
                        {formatShortDate(u.createdAt)}
                      </td>
                      {isSupervisor && (
                        <td className="p-3 text-right">
                          {canManage && (
                            <div className="flex justify-end gap-1.5">
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={busyId === u.id}
                                onClick={() =>
                                  setConfirmState({
                                    title:
                                      u.role === "admin"
                                        ? "Demote admin?"
                                        : "Promote to admin?",
                                    description:
                                      u.role === "admin"
                                        ? `${u.email} will lose access to the Control Center.`
                                        : `${u.email} will gain admin access to manage tickets and review moderation.`,
                                    actionLabel:
                                      u.role === "admin"
                                        ? "Demote"
                                        : "Promote",
                                    onConfirm: () =>
                                      runUserAction(
                                        u.id,
                                        u.role === "admin"
                                          ? demoteFromAdminAction
                                          : promoteToAdminAction,
                                        u.role === "admin"
                                          ? "User demoted"
                                          : "Promoted to admin",
                                      ),
                                  })
                                }
                              >
                                {u.role === "admin" ? "Demote" : "Make Admin"}
                              </Button>

                              <Button
                                size="sm"
                                variant={u.blocked ? "secondary" : "destructive"}
                                disabled={busyId === u.id}
                                onClick={() =>
                                  setConfirmState({
                                    title: u.blocked
                                      ? "Unblock user?"
                                      : "Block user?",
                                    description: u.blocked
                                      ? `${u.email} will be able to sign in and use Smart Notes again.`
                                      : `${u.email} will be locked out of their workspace until unblocked.`,
                                    actionLabel: u.blocked ? "Unblock" : "Block",
                                    destructive: !u.blocked,
                                    onConfirm: () =>
                                      runUserAction(
                                        u.id,
                                        u.blocked
                                          ? unblockUserAction
                                          : blockUserAction,
                                        u.blocked
                                          ? "User unblocked"
                                          : "User blocked",
                                      ),
                                  })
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
                  );
                })}
              </tbody>
            </table>
            {filteredUsers.length === 0 && (
              <div className="text-muted-foreground p-10 text-center text-sm">
                No users match the current filters.
              </div>
            )}
          </div>
        </div>
      )}

      {/* REVIEWS TAB */}
      {section === "reviews" && (
        <div className="space-y-5">
          <div className="bg-card grid gap-4 rounded-xl border p-5 sm:grid-cols-[180px_1fr]">
            <div className="flex flex-col justify-center">
              <p className="text-4xl font-semibold tracking-tight tabular-nums">
                {kpis.avgRating}
              </p>
              <div className="mt-1 flex items-center gap-0.5">
                {[1, 2, 3, 4, 5].map((i) => (
                  <Star
                    key={i}
                    className={
                      kpis.avgRating !== "—" && i <= Math.round(Number(kpis.avgRating))
                        ? "fill-foreground text-foreground size-3.5"
                        : "text-muted-foreground size-3.5"
                    }
                  />
                ))}
              </div>
              <p className="text-muted-foreground mt-1 text-xs tabular-nums">
                {reviews.length} total reviews
              </p>
            </div>

            <div className="space-y-1.5">
              {starDistribution.map(({ stars, count }) => {
                const pct =
                  reviews.length > 0 ? Math.round((count / reviews.length) * 100) : 0;
                return (
                  <div key={stars} className="flex items-center gap-2.5 text-xs">
                    <span className="w-8 shrink-0 font-medium tabular-nums">
                      {stars} ★
                    </span>
                    <div className="bg-muted h-2 flex-1 overflow-hidden rounded-full">
                      <div
                        className="bg-foreground h-full rounded-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-muted-foreground w-10 shrink-0 text-right tabular-nums">
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {filteredReviews.length === 0 ? (
            <div className="rounded-xl border border-dashed p-12 text-center">
              <Star className="text-muted-foreground mx-auto size-8" />
              <p className="mt-3 text-sm font-medium">No reviews found</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredReviews.map((review) => (
                <div
                  key={review.id}
                  className="bg-card space-y-3 rounded-xl border p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold">
                          {review.user.name || review.user.email}
                        </span>
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((i) => (
                            <Star
                              key={i}
                              className={
                                i <= review.rating
                                  ? "fill-foreground text-foreground size-3"
                                  : "text-muted-foreground size-3"
                              }
                            />
                          ))}
                        </div>
                      </div>
                      <p className="text-muted-foreground text-xs">
                        {review.user.email} · {formatShortDate(review.createdAt)}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          setOpenReplyId((prev) =>
                            prev === review.id ? null : review.id,
                          )
                        }
                      >
                        <MessageSquare className="mr-1.5 size-3.5" />
                        Reply
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={busyId === review.id}
                        aria-label="Delete review"
                        onClick={() =>
                          setConfirmState({
                            title: "Delete review?",
                            description: `This permanently deletes the review from ${review.user.email} and all its replies.`,
                            actionLabel: "Delete",
                            destructive: true,
                            onConfirm: () => handleDeleteReview(review.id),
                          })
                        }
                      >
                        <Trash2 className="text-muted-foreground hover:text-destructive size-4" />
                      </Button>
                    </div>
                  </div>

                  {review.comment && (
                    <p className="text-sm leading-relaxed">{review.comment}</p>
                  )}

                  {review.replies.length > 0 && (
                    <div className="space-y-2 border-l-2 pl-3">
                      {review.replies.map((reply) => (
                        <div key={reply.id} className="text-xs">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold">
                              {reply.user.name || reply.user.email}
                            </span>
                            <span className="text-muted-foreground">
                              {formatShortDate(reply.createdAt)}
                            </span>
                          </div>
                          <p className="text-muted-foreground mt-0.5 leading-relaxed">
                            {reply.comment}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {openReplyId === review.id && (
                    <div className="space-y-2 border-t pt-3">
                      <Textarea
                        rows={2}
                        placeholder="Write a staff reply..."
                        value={replyDrafts[review.id] ?? ""}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({
                            ...prev,
                            [review.id]: e.target.value,
                          }))
                        }
                      />
                      <div className="flex justify-end gap-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setOpenReplyId(null)}
                        >
                          Cancel
                        </Button>
                        <Button
                          size="sm"
                          disabled={
                            busyId === review.id ||
                            !(replyDrafts[review.id] ?? "").trim()
                          }
                          onClick={() => void handlePostReply(review.id)}
                        >
                          {busyId === review.id && (
                            <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                          )}
                          Post Reply
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <TicketDetailDialog
        ticket={selectedTicket}
        open={selectedTicket !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedTicketId(null);
        }}
      />

      <AlertDialog
        open={confirmState !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmState(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirmState?.title}</AlertDialogTitle>
            <AlertDialogDescription>
              {confirmState?.description}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className={
                confirmState?.destructive
                  ? "bg-destructive text-white hover:bg-destructive/90"
                  : undefined
              }
              onClick={() => {
                const action = confirmState?.onConfirm;
                setConfirmState(null);
                if (action) void action();
              }}
            >
              {confirmState?.actionLabel}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
