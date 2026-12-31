import { describe, expect, test } from "vitest";
import { emailProblem } from "./validate";

describe("emailProblem", () => {
  test("accepts normal university email addresses", () => {
    expect(emailProblem("fatin@g.bracu.ac.bd")).toBeUndefined();
    expect(emailProblem("fatin.istiaq@g.bracu.ac.bd")).toBeUndefined();
    expect(emailProblem("fatin123@g.bracu.ac.bd")).toBeUndefined();
  });

  test("rejects email addresses containing a plus", () => {
    expect(emailProblem("fatin+2@g.bracu.ac.bd")).toBe(
      "Leave out the + and what follows it, up to the @.",
    );
    expect(emailProblem("fatin+test@g.bracu.ac.bd")).toBe(
      "Leave out the + and what follows it, up to the @.",
    );
  });

  test("keeps the existing error message for other invalid addresses", () => {
    expect(emailProblem("fatin@gmail.com")).toBe(
      "Use your @g.bracu.ac.bd address.",
    );
    expect(emailProblem("invalid-email")).toBe(
      "Use your @g.bracu.ac.bd address.",
    );
    expect(emailProblem("@g.bracu.ac.bd")).toBe(
      "Use your @g.bracu.ac.bd address.",
    );
  });
});
