import { test, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { ToolCallBadge } from "../ToolCallBadge";
import type { ToolInvocation } from "ai";

afterEach(() => {
  cleanup();
});

function makeInvocation(
  toolName: string,
  args: Record<string, unknown>,
  state: "call" | "result" = "result"
): ToolInvocation {
  return {
    toolCallId: "test-id",
    toolName,
    args,
    state,
    ...(state === "result" ? { result: "ok" } : {}),
  } as ToolInvocation;
}

test("str_replace_editor create in-progress shows spinner and Creating label", () => {
  render(<ToolCallBadge toolInvocation={makeInvocation("str_replace_editor", { command: "create", path: "/Card.jsx" }, "call")} />);
  expect(screen.getByText("Creating Card.jsx")).toBeDefined();
  expect(document.querySelector(".animate-spin")).toBeTruthy();
});

test("str_replace_editor create result shows green dot and Creating label", () => {
  render(<ToolCallBadge toolInvocation={makeInvocation("str_replace_editor", { command: "create", path: "/Card.jsx" })} />);
  expect(screen.getByText("Creating Card.jsx")).toBeDefined();
  expect(document.querySelector(".animate-spin")).toBeNull();
  expect(document.querySelector(".bg-emerald-500")).toBeTruthy();
});

test("str_replace_editor str_replace shows Editing label", () => {
  render(<ToolCallBadge toolInvocation={makeInvocation("str_replace_editor", { command: "str_replace", path: "/App.jsx" })} />);
  expect(screen.getByText("Editing App.jsx")).toBeDefined();
});

test("str_replace_editor insert shows Editing label", () => {
  render(<ToolCallBadge toolInvocation={makeInvocation("str_replace_editor", { command: "insert", path: "/App.jsx" })} />);
  expect(screen.getByText("Editing App.jsx")).toBeDefined();
});

test("str_replace_editor view shows Viewing label", () => {
  render(<ToolCallBadge toolInvocation={makeInvocation("str_replace_editor", { command: "view", path: "/index.tsx" })} />);
  expect(screen.getByText("Viewing index.tsx")).toBeDefined();
});

test("str_replace_editor undo_edit shows Reverting label", () => {
  render(<ToolCallBadge toolInvocation={makeInvocation("str_replace_editor", { command: "undo_edit", path: "/index.tsx" })} />);
  expect(screen.getByText("Reverting index.tsx")).toBeDefined();
});

test("file_manager rename shows Renaming label", () => {
  render(<ToolCallBadge toolInvocation={makeInvocation("file_manager", { command: "rename", path: "/old.jsx" })} />);
  expect(screen.getByText("Renaming old.jsx")).toBeDefined();
});

test("file_manager delete shows Deleting label", () => {
  render(<ToolCallBadge toolInvocation={makeInvocation("file_manager", { command: "delete", path: "/old.jsx" })} />);
  expect(screen.getByText("Deleting old.jsx")).toBeDefined();
});

test("unknown tool name falls back to raw toolName", () => {
  render(<ToolCallBadge toolInvocation={makeInvocation("some_other_tool", {})} />);
  expect(screen.getByText("some_other_tool")).toBeDefined();
});

test("missing args.path falls back to 'file'", () => {
  render(<ToolCallBadge toolInvocation={makeInvocation("str_replace_editor", { command: "create" })} />);
  expect(screen.getByText("Creating file")).toBeDefined();
});
