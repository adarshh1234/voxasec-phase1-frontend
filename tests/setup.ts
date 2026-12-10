import "@testing-library/jest-dom/vitest";
import React from "react";
import { vi } from "vitest";

vi.mock("@monaco-editor/react", () => ({
  __esModule: true,
  default: ({ value }: { value?: string }) =>
    React.createElement("pre", { "data-testid": "mock-monaco-editor" }, value),
  DiffEditor: ({ original, modified }: { original?: string; modified?: string }) =>
    React.createElement(
      "div",
      { "data-testid": "mock-monaco-diff" },
      React.createElement("pre", null, original),
      React.createElement("pre", null, modified)
    ),
}));
