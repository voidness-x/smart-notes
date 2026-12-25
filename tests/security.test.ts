import { describe, expect, it } from "vitest";
import {
  isValidImageUrl,
  isValidUUID,
  sanitizeHTML,
  sanitizeNoteHTML,
} from "@/lib/security";
import {
  emailSchema,
  inviteTokenSchema,
  passwordSchema,
  validateInput,
} from "@/lib/validation";

describe("HTML sanitization", () => {
  it("strips script tags, event handlers, and javascript URLs", () => {
    const dirty =
      '<p onclick="alert(1)">Hello</p><script>alert(2)</script><a href="javascript:alert(3)">bad</a>';
    const clean = sanitizeHTML(dirty);
    expect(clean).not.toContain("<script");
    expect(clean).not.toContain("onclick");
    expect(clean).not.toContain("javascript:");
    expect(clean).toContain("<p>Hello</p>");
    expect(clean).toContain('rel="noopener noreferrer nofollow"');
  });

  it("blocks SVG data URLs in note HTML and allows safe PNG/HTTPS images", () => {
    const dirty =
      '<img src="data:image/svg+xml;base64,PHN2Zy8+"><img src="https://example.com/a.png" alt="ok"><img src="data:image/png;base64,iVBORw0KGgo=">';
    const clean = sanitizeNoteHTML(dirty);
    expect(clean).not.toContain("svg+xml");
    expect(clean).toContain('src="https://example.com/a.png"');
    expect(clean).toContain("data:image/png;base64,iVBORw0KGgo=");
  });

  it("rejects unsafe image URLs", () => {
    expect(isValidImageUrl("data:image/svg+xml;base64,PHN2Zz4=")).toBe(false);
    expect(isValidImageUrl("http://example.com/avatar.png")).toBe(false);
    expect(isValidImageUrl("https://example.com/avatar.png")).toBe(true);
    expect(isValidImageUrl("data:image/webp;base64,UklGRg==")).toBe(true);
  });

  it("allows safe Tiptap task lists and neutralizes unsafe input elements", () => {
    const taskHtml =
      '<ul data-type="taskList"><li data-type="taskItem" data-checked="true"><label><input type="checkbox" checked="checked" onfocus="alert(1)"><span></span></label><div><p>Done</p></div></li></ul><input type="text" value="bad" onclick="alert(2)">';
    const clean = sanitizeNoteHTML(taskHtml);
    expect(clean).toContain('data-type="taskList"');
    expect(clean).toContain('data-type="taskItem"');
    expect(clean).toContain('data-checked="true"');
    expect(clean).toContain('type="checkbox"');
    expect(clean).toContain('checked="checked"');
    expect(clean).not.toContain('type="text"');
    expect(clean).not.toContain("onfocus");
    expect(clean).not.toContain("onclick");
  });

  it("validates UUID format", () => {
    expect(isValidUUID("550e8400-e29b-41d4-a716-446655440000")).toBe(true);
    expect(isValidUUID("not-a-uuid")).toBe(false);
  });
});

describe("Zod validation", () => {
  it("validates emails and passwords with Zod v4 issues", () => {
    expect(validateInput(emailSchema, "user@example.com").success).toBe(true);
    expect(validateInput(emailSchema, "bad").success).toBe(false);
    expect(validateInput(passwordSchema, "short").success).toBe(false);
    expect(validateInput(passwordSchema, "strongpass123").success).toBe(true);
  });

  it("validates hex invite tokens", () => {
    expect(validateInput(inviteTokenSchema, "a".repeat(64)).success).toBe(true);
    expect(validateInput(inviteTokenSchema, "z".repeat(64)).success).toBe(false);
  });
});
