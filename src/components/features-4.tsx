import {
  BookOpen,
  Command,
  FileDown,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";

const features = [
  {
    icon: BookOpen,
    title: "Notebooks, Pinning & Archive",
    description:
      "Organize notes into notebooks, pin priorities to the top, archive finished work, and filter instantly by tags or fuzzy search.",
    span: "md:col-span-2",
  },
  {
    icon: Sparkles,
    title: "AI Q&A Assistant",
    description:
      "Summarize notes, extract action items, and query your entire workspace in seconds with safe plain-text responses.",
    span: "",
  },
  {
    icon: Users,
    title: "Real-Time Collaboration",
    description:
      "Invite teammates via secure link or User ID, co-edit live with Supabase Realtime, and revoke access per collaborator anytime.",
    span: "",
  },
  {
    icon: Command,
    title: "Command Palette (⌘K)",
    description:
      "Jump to any note, create drafts, toggle themes, or navigate straight to Support and Reviews without lifting your hands.",
    span: "md:col-span-2",
  },
  {
    icon: FileDown,
    title: "PDF & Markdown",
    description:
      "Import validated PDFs into editable notes and export crisp PDF or Markdown files in one click.",
    span: "md:col-span-2",
  },
  {
    icon: ShieldCheck,
    title: "Zero-Trust Security",
    description:
      "Row Level Security in Postgres, strict HTML sanitization, Zod validation, and SHA-pinned CI/CD scanning on every push.",
    span: "",
  },
];

export default function Features() {
  return (
    <section id="features" className="bg-background border-t py-20 md:py-28">
      <div className="mx-auto max-w-6xl space-y-12 px-6">
        <div className="max-w-2xl space-y-4">
          <p className="text-muted-foreground font-mono text-xs uppercase tracking-widest">
            Features
          </p>
          <h2 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl lg:text-5xl">
            Everything you need to capture and refine ideas.
          </h2>
          <p className="text-muted-foreground max-w-xl text-base">
            Designed around a quiet monochrome canvas so nothing competes with your
            writing.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {features.map(({ icon: Icon, title, description, span }) => (
            <div
              key={title}
              className={`bg-card hover:bg-muted/40 group flex flex-col justify-between gap-6 rounded-2xl border p-7 transition-colors duration-200 ${span}`}
            >
              <div className="bg-muted flex size-10 items-center justify-center rounded-lg border">
                <Icon className="text-foreground size-4" />
              </div>
              <div className="space-y-2">
                <h3 className="text-base font-semibold tracking-tight">{title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  {description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
