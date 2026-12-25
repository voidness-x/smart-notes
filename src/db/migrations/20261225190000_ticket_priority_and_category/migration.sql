-- Add ticket priority and category fields for the modernized support dashboard
ALTER TABLE "public"."SupportTicket"
  ADD COLUMN IF NOT EXISTS "priority" TEXT NOT NULL DEFAULT 'normal',
  ADD COLUMN IF NOT EXISTS "category" TEXT NOT NULL DEFAULT 'general';

CREATE INDEX IF NOT EXISTS "SupportTicket_status_priority_idx"
  ON "public"."SupportTicket"("status", "priority");
