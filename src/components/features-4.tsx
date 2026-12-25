import { BookOpen, Shield, Users, Sparkles, FileDown, Zap } from "lucide-react";

const features = [
  {
    icon: BookOpen,
    title: "Notebooks & Organization",
    description:
      "Group notes into color-coded notebooks, pin favorites, archive completed drafts, and filter by tags or instant search.",
  },
  {
    icon: Shield,
    title: "Security First",
    description:
      "Strict input validation, server-side HTML sanitization, Supabase Auth, and automated CI/CD security scanning on every release.",
  },
  {
    icon: Users,
    title: "Real-Time Collaboration",
    description:
      "Invite teammates via secure link or user ID and co-edit notes live with automatic sync and graceful polling fallback.",
  },
  {
    icon: Sparkles,
    title: "AI Assistant",
    description:
      "Ask questions across all of your active notes to summarize ideas, extract action items, and find answers in seconds.",
  },
  {
    icon: FileDown,
    title: "PDF & Markdown",
    description:
      "Import existing PDFs straight into editable notes and export clean PDF or Markdown files with a single click.",
  },
  {
    icon: Zap,
    title: "Fast & Responsive",
    description:
      "Built on Next.js 16 and React 19 with debounced autosave, dark mode, and a distraction-free workspace on every screen.",
  },
];

export default function Features() {
  return (
    <section id="features" className="bg-background py-16 md:py-24">
      <div className="mx-auto max-w-5xl space-y-12 px-6">
        <div className="mx-auto max-w-xl space-y-4 text-center">
          <h2 className="text-balance text-4xl font-medium lg:text-5xl">
            Everything you need to think clearly
          </h2>
          <p className="text-muted-foreground">
            Smart Notes combines a calm rich-text editor with notebooks, real-time
            collaboration, export tools, and AI insights.
          </p>
        </div>

        <div className="grid divide-x divide-y border sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, description }) => (
            <div key={title} className="space-y-3 p-8 md:p-10">
              <div className="flex items-center gap-2">
                <Icon className="text-primary size-4" />
                <h3 className="text-sm font-semibold">{title}</h3>
              </div>
              <p className="text-muted-foreground text-sm leading-relaxed">
                {description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
