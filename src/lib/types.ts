export type ActionResult<T = undefined> = T extends undefined
  ? { errorMessage: string | null; success?: boolean }
  : { errorMessage: string | null; data?: T; success?: boolean };

export type TicketPriority = "low" | "normal" | "high" | "urgent";
export type TicketCategory = "bug" | "feature" | "account" | "general";

export type UserSummary = {
  id: string;
  email: string;
  name?: string | null;
  avatarUrl?: string | null;
  role?: string | null;
};

export type NotebookItem = {
  id: string;
  name: string;
  color: string;
  _count?: { notes: number };
};

export type NoteItem = {
  id: string;
  title: string | null;
  text: string;
  tags: string[];
  pinned: boolean;
  archived: boolean;
  isCollaborative: boolean;
  authorId: string;
  notebookId: string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
};

export type AdminUserItem = {
  id: string;
  email: string;
  name: string | null;
  avatarUrl?: string | null;
  role: string;
  blocked: boolean;
  createdAt: Date | string;
  lastActiveAt: Date | string | null;
  _count?: {
    notes: number;
    supportTickets: number;
  };
};

export type SupportTicketItem = {
  id: string;
  userId: string;
  email: string;
  title: string;
  description: string;
  photoUrl: string | null;
  status: string;
  priority: string;
  category: string;
  solution: string | null;
  satisfied: boolean | null;
  createdAt: Date | string;
  handledAt?: Date | string | null;
  handledById: string | null;
  handledBy?: { id: string; name: string | null; email: string } | null;
  user?: { id: string; name: string | null; email: string } | null;
};

export type TicketStatItem = {
  handler: { id: string; name: string | null; email: string } | null;
  count: number;
};

export type ReviewReplyItem = {
  id: string;
  reviewId: string;
  userId: string;
  comment: string;
  createdAt: Date | string;
  updatedAt: Date | string;
  user: UserSummary;
};

export type ReviewItem = {
  id: string;
  userId: string;
  rating: number;
  comment: string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
  user: UserSummary;
  replies: ReviewReplyItem[];
};
