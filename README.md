# Smart Notes

A fast, secure, AI-powered note-taking workspace built with **Next.js 16**, **React 19**, **TypeScript**, **Prisma**, **Supabase (Auth + PostgreSQL + Realtime)**, and **OpenAI**.

Live domain target: **https://smartnotes.voidness.dev**

## Features

- **Rich Text Editor (Tiptap 3):** Headings, formatting, alignment, code blocks, safe links, and compressed inline images with live word/character/reading-time counters and debounced autosave.
- **Notebooks, Pinning & Archive:** Color-coded notebooks, pinned-first sorting, archive/restore workflow, tag filters, and instant fuzzy search (`fuse.js`).
- **AI Assistant:** Ask questions across your active notes with quick prompt chips and safe plain-text rendering (zero `dangerouslySetInnerHTML`).
- **Real-Time Collaboration:** Toggle collaboration on any note, invite teammates via token link or user ID, and co-edit with Supabase Realtime + automatic polling fallback.
- **Import & Export:** Import PDFs (magic-byte + size validated) into notes, and export notes to **PDF** or **Markdown (`.md`)**.
- **Accounts, Reviews & Support:** Supabase SSR auth with PKCE callback route, profile avatars, public reviews with replies, and a role-protected Admin/Supervisor control panel for users and support tickets.

## Security & CI/CD

Every pull request and push to `main` passes automated gates before merge:

- **CI (`.github/workflows/ci.yml`):** Prisma validation/generation, `typecheck`, `lint` (`@typescript-eslint/no-explicit-any` and `react-hooks/set-state-in-effect` as errors), Vitest unit tests, and production `next build`.
- **Security (`.github/workflows/security.yml`):** Gitleaks + TruffleHog secret scanning, GitHub CodeQL (`security-extended`), Semgrep (TypeScript, Next.js, OWASP Top 10, secrets), `pnpm audit --audit-level=high`, Trivy filesystem scan, and PR Dependency Review.
- **Supply Chain:** All GitHub Actions are SHA-pinned, Dependabot runs weekly with 7-day cooldowns, and `main` branch protection requires all CI & security checks to pass.

See [SECURITY.md](./SECURITY.md) for vulnerability reporting and controls.

## Local Development

```bash
pnpm install
cp .env.example .env.local
# Fill in DATABASE_URL, DIRECT_URL, NEXT_PUBLIC_SUPABASE_URL,
# NEXT_PUBLIC_SUPABASE_ANON_KEY, and OPENAI_API_KEY.

pnpm db:generate
pnpm db:migrate   # applies SQL migrations to your database
pnpm dev
```

### Scripts

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Start Next.js dev server with Turbopack |
| `pnpm build` | Generate Prisma client and build for production |
| `pnpm typecheck` | Run strict TypeScript check (`tsc --noEmit`) |
| `pnpm lint` | Run ESLint 9 with Next.js 16 flat config |
| `pnpm test` | Run Vitest unit & security tests |
| `pnpm audit` | Check for High/Critical dependency vulnerabilities |
| `pnpm db:validate` | Validate `src/db/schema.prisma` |
| `pnpm db:migrate` | Apply pending Prisma migrations (`migrate deploy`) |
| `pnpm db:push` | Sync schema directly (dev/prototyping) |

## Database Migration (Supabase Live DB)

This rewrite streamlines the database schema with:
- A clean `Notebook` model (`id`, `name`, `color`, `authorId`) linked directly from `Note.notebookId` (`ON DELETE SET NULL`).
- `Note.archived` (`Boolean`, default `false`) for archiving completed notes.
- Composite indexes on `Note(authorId, updatedAt)`, `Note(authorId, archived)`, and `Note(notebookId)`.
- Removal of unused legacy `NoteNotebook` and `NotebookCollaborator` join tables.

To apply the migration to your live Supabase PostgreSQL database:

```bash
# Ensure DATABASE_URL (pooled :6543) and DIRECT_URL (direct :5432) are set
pnpm db:migrate
```

*(The migration in `src/db/migrations/20261225000000_clean_notebooks_and_archive/migration.sql` is idempotent and safe to run against existing databases.)*

## Deploying to `smartnotes.voidness.dev` (Cloudflare + Vercel + Supabase)

### 1. Cloudflare DNS
In your `voidness.dev` zone on Cloudflare, add:
- **Type:** `CNAME`
- **Name:** `smartnotes`
- **Target:** `cname.vercel-dns.com`
- **Proxy status:** **DNS only** (grey cloud) — required so Vercel can automatically issue and renew the TLS certificate without redirect loops.

### 2. Vercel Project
1. In **Project Settings -> Domains**, add `smartnotes.voidness.dev` and confirm verification.
2. In **Project Settings -> Environment Variables**, set for **Production** (and Preview where appropriate):
   - `DATABASE_URL` (Supabase pooled connection string with `?pgbouncer=true&sslmode=require`)
   - `DIRECT_URL` (Supabase direct connection string with `?sslmode=require`)
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` *(optional, server-only, for auth user cleanup on account deletion)*
   - `OPENAI_API_KEY`
   - `NEXT_PUBLIC_APP_URL` = `https://smartnotes.voidness.dev`
   - `NEXT_PUBLIC_CONTACT_EMAIL` = `contact@voidness.dev` *(optional)*

### 3. Supabase Auth
In **Authentication -> URL Configuration**:
- **Site URL:** `https://smartnotes.voidness.dev`
- **Redirect URLs:**
  - `https://smartnotes.voidness.dev/auth/callback`
  - `https://smartnotes.voidness.dev/auth/confirm`
  - `https://smartnotes.voidness.dev/reset-password`
  - `http://localhost:3000/**` *(for local development)*
