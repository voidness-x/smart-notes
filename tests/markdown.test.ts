import { describe, expect, it } from "vitest";
import { htmlToMarkdown, toSafeFileName } from "@/lib/markdown";

describe("markdown export helpers", () => {
  it("converts rich note HTML to clean Markdown", () => {
    const html =
      '<h1>Plan</h1><p>Read <strong>this</strong> and <em>that</em>.</p><ul><li>One</li><li>Two</li></ul><p><a href="https://smartnotes.voidness.dev">Link</a></p>';
    const md = htmlToMarkdown("Weekly Notes", html);
    expect(md).toContain("# Weekly Notes");
    expect(md).toContain("**this**");
    expect(md).toContain("*that*");
    expect(md).toContain("- One");
    expect(md).toContain("[Link](https://smartnotes.voidness.dev)");
  });

  it("sanitizes exported file names", () => {
    expect(toSafeFileName("My Q4 Plan / Notes!!")).toBe("my-q4-plan-notes");
    expect(toSafeFileName("   ")).toBe("note");
  });
});
