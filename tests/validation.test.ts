import { describe, expect, it } from "vitest";
import {
  notebookColorSchema,
  notebookNameSchema,
  ticketCategorySchema,
  ticketPrioritySchema,
  validateInput,
} from "@/lib/validation";

describe("Ticket & notebook schemas", () => {
  it("validates ticket priority values", () => {
    for (const p of ["low", "normal", "high", "urgent"]) {
      expect(validateInput(ticketPrioritySchema, p).success).toBe(true);
    }
    expect(validateInput(ticketPrioritySchema, "critical").success).toBe(false);
    expect(validateInput(ticketPrioritySchema, "").success).toBe(false);
  });

  it("validates ticket category values", () => {
    for (const c of ["bug", "feature", "account", "general"]) {
      expect(validateInput(ticketCategorySchema, c).success).toBe(true);
    }
    expect(validateInput(ticketCategorySchema, "billing").success).toBe(false);
  });

  it("validates notebook names", () => {
    expect(validateInput(notebookNameSchema, "Work Notes").success).toBe(true);
    expect(validateInput(notebookNameSchema, "   ").success).toBe(false);
    expect(validateInput(notebookNameSchema, "a".repeat(61)).success).toBe(false);
  });

  it("validates notebook hex colors", () => {
    expect(validateInput(notebookColorSchema, "#171717").success).toBe(true);
    expect(validateInput(notebookColorSchema, "#ffffff").success).toBe(true);
    expect(validateInput(notebookColorSchema, "red").success).toBe(false);
    expect(validateInput(notebookColorSchema, "#12345").success).toBe(false);
  });
});
