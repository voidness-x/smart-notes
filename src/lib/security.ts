import sanitizeHtmlLib from "sanitize-html";
import { prisma } from "@/db/prisma";

const SAFE_IMAGE_DATA_URL_REGEX =
  /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=\s]+$/i;

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function sanitizeHTML(dirty: string): string {
  if (!dirty) return "";

  return sanitizeHtmlLib(dirty, {
    allowedTags: [
      "p",
      "br",
      "strong",
      "em",
      "u",
      "s",
      "h1",
      "h2",
      "h3",
      "h4",
      "h5",
      "h6",
      "ul",
      "ol",
      "li",
      "a",
      "code",
      "pre",
      "blockquote",
    ],
    allowedAttributes: {
      a: ["href", "title", "target", "rel"],
    },
    allowedSchemes: ["http", "https", "mailto"],
    transformTags: {
      a: (tagName, attribs) => ({
        tagName,
        attribs: {
          ...attribs,
          rel: "noopener noreferrer nofollow",
        },
      }),
    },
  });
}

export function sanitizeNoteHTML(dirty: string): string {
  if (!dirty) return "";

  return sanitizeHtmlLib(dirty, {
    allowedTags: [
      "p",
      "br",
      "strong",
      "em",
      "u",
      "s",
      "h1",
      "h2",
      "h3",
      "ul",
      "ol",
      "li",
      "a",
      "code",
      "pre",
      "blockquote",
      "hr",
      "div",
      "label",
      "span",
      "input",
      "img",
    ],
    allowedAttributes: {
      a: ["href", "title", "target", "rel", "class"],
      img: ["src", "alt", "width", "height", "class"],
      ul: ["data-type"],
      li: ["data-type", "data-checked"],
      input: ["type", "checked", "disabled"],
      p: ["style"],
      h1: ["style"],
      h2: ["style"],
      h3: ["style"],
    },
    allowedStyles: {
      p: { "text-align": [/^(left|right|center|justify)$/] },
      h1: { "text-align": [/^(left|right|center|justify)$/] },
      h2: { "text-align": [/^(left|right|center|justify)$/] },
      h3: { "text-align": [/^(left|right|center|justify)$/] },
    },
    allowedSchemes: ["http", "https", "mailto"],
    allowedSchemesByTag: {
      img: ["https", "data"],
    },
    transformTags: {
      a: (tagName, attribs) => ({
        tagName,
        attribs: {
          ...attribs,
          rel: "noopener noreferrer nofollow",
        },
      }),
      input: (tagName, attribs) => {
        if ((attribs.type || "").toLowerCase() !== "checkbox") {
          return { tagName: "span", attribs: {} };
        }
        const safeAttribs: Record<string, string> = { type: "checkbox" };
        if (attribs.checked !== undefined) safeAttribs.checked = "checked";
        if (attribs.disabled !== undefined) safeAttribs.disabled = "disabled";
        return { tagName, attribs: safeAttribs };
      },
      img: (tagName, attribs) => {
        const src = attribs.src || "";
        const isSafeHttps = src.startsWith("https://");
        const isSafeDataImage = SAFE_IMAGE_DATA_URL_REGEX.test(src);
        if (!isSafeHttps && !isSafeDataImage) {
          return { tagName: "span", attribs: {} };
        }
        return { tagName, attribs };
      },
    },
  });
}

export function isValidImageUrl(url: string, maxBytes = 2_000_000): boolean {
  if (!url || typeof url !== "string" || url.length > maxBytes) {
    return false;
  }
  if (SAFE_IMAGE_DATA_URL_REGEX.test(url)) {
    return true;
  }
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function isValidUUID(uuid: string): boolean {
  return UUID_REGEX.test(uuid);
}

export async function canAccessNote(noteId: string, userId: string): Promise<boolean> {
  try {
    const note = await prisma.note.findUnique({
      where: { id: noteId },
      select: { authorId: true, collaborators: { select: { id: true } } },
    });
    return note
      ? note.authorId === userId ||
          note.collaborators.some((c: { id: string }) => c.id === userId)
      : false;
  } catch {
    return false;
  }
}

export async function isNoteAuthor(noteId: string, userId: string): Promise<boolean> {
  try {
    const note = await prisma.note.findUnique({
      where: { id: noteId },
      select: { authorId: true },
    });
    return note?.authorId === userId;
  } catch {
    return false;
  }
}
