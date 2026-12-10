import { describe, expect, it } from "vitest";
import { detectLanguageFromCode, detectLanguageFromFilename } from "@/lib/utils/languages";

describe("language detection utilities", () => {
  it("detects languages from code snippets", () => {
    expect(detectLanguageFromCode("def handler(x: int):\n    return x + 1")).toBe("python");
    expect(detectLanguageFromCode("package main\nfunc main() {}")).toBe("go");
    expect(detectLanguageFromCode("FROM node:20-alpine\nRUN npm ci")).toBe("dockerfile");
  });

  it("detects languages from filenames", () => {
    expect(detectLanguageFromFilename("Dockerfile")).toBe("dockerfile");
    expect(detectLanguageFromFilename("service.rs")).toBe("rust");
    expect(detectLanguageFromFilename("handler.ts")).toBe("typescript");
  });
});
