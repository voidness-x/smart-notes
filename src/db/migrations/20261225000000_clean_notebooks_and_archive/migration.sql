-- Clean Notebooks & Note Archive migration (idempotent for live Supabase Postgres)

-- 1. Drop unused legacy join tables if present
DROP TABLE IF EXISTS "NoteNotebook";
DROP TABLE IF EXISTS "NotebookCollaborator";

-- 2. Create streamlined Notebook table if it does not exist
CREATE TABLE IF NOT EXISTS "Notebook" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "color" TEXT NOT NULL DEFAULT '#6366f1',
    "authorId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Notebook_pkey" PRIMARY KEY ("id")
);

-- 3. Remove legacy Notebook columns if migrating from an older Notebook table
ALTER TABLE "Notebook" DROP COLUMN IF EXISTS "slug";
ALTER TABLE "Notebook" DROP COLUMN IF EXISTS "description";
ALTER TABLE "Notebook" DROP COLUMN IF EXISTS "parentId";
ALTER TABLE "Notebook" DROP COLUMN IF EXISTS "orderIndex";
ALTER TABLE "Notebook" ALTER COLUMN "color" SET DEFAULT '#6366f1';
UPDATE "Notebook" SET "color" = '#6366f1' WHERE "color" IS NULL;
ALTER TABLE "Notebook" ALTER COLUMN "color" SET NOT NULL;

-- 4. Add archive and direct notebook relation to Note
ALTER TABLE "Note" ADD COLUMN IF NOT EXISTS "archived" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Note" ADD COLUMN IF NOT EXISTS "notebookId" TEXT;

-- 5. Foreign keys (guarded for idempotency)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'Notebook_authorId_fkey'
    ) THEN
        ALTER TABLE "Notebook"
            ADD CONSTRAINT "Notebook_authorId_fkey"
            FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'Note_notebookId_fkey'
    ) THEN
        ALTER TABLE "Note"
            ADD CONSTRAINT "Note_notebookId_fkey"
            FOREIGN KEY ("notebookId") REFERENCES "Notebook"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

-- 6. Indexes
DROP INDEX IF EXISTS "Notebook_authorId_slug_key";
DROP INDEX IF EXISTS "Notebook_parentId_orderIndex_idx";

CREATE UNIQUE INDEX IF NOT EXISTS "Notebook_authorId_name_key" ON "Notebook"("authorId", "name");
CREATE INDEX IF NOT EXISTS "Notebook_authorId_idx" ON "Notebook"("authorId");
CREATE INDEX IF NOT EXISTS "Note_authorId_updatedAt_idx" ON "Note"("authorId", "updatedAt");
CREATE INDEX IF NOT EXISTS "Note_authorId_archived_idx" ON "Note"("authorId", "archived");
CREATE INDEX IF NOT EXISTS "Note_notebookId_idx" ON "Note"("notebookId");
