import { describe, test, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useAuth } from "@/hooks/use-auth";

const mockPush = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}));

vi.mock("@/actions", () => ({
  signIn: vi.fn(),
  signUp: vi.fn(),
}));

vi.mock("@/lib/anon-work-tracker", () => ({
  getAnonWorkData: vi.fn(),
  clearAnonWork: vi.fn(),
}));

vi.mock("@/actions/get-projects", () => ({
  getProjects: vi.fn(),
}));

vi.mock("@/actions/create-project", () => ({
  createProject: vi.fn(),
}));

import { signIn as signInAction, signUp as signUpAction } from "@/actions";
import { getAnonWorkData, clearAnonWork } from "@/lib/anon-work-tracker";
import { getProjects } from "@/actions/get-projects";
import { createProject } from "@/actions/create-project";

const mockSignInAction = vi.mocked(signInAction);
const mockSignUpAction = vi.mocked(signUpAction);
const mockGetAnonWorkData = vi.mocked(getAnonWorkData);
const mockClearAnonWork = vi.mocked(clearAnonWork);
const mockGetProjects = vi.mocked(getProjects);
const mockCreateProject = vi.mocked(createProject);

const SUCCESS = { success: true };
const FAILURE = { success: false, error: "Invalid credentials" };

beforeEach(() => {
  vi.clearAllMocks();
  mockGetAnonWorkData.mockReturnValue(null);
  mockGetProjects.mockResolvedValue([]);
  mockCreateProject.mockResolvedValue({ id: "new-project-id" } as any);
});

describe("useAuth — initial state", () => {
  test("isLoading starts false", () => {
    const { result } = renderHook(() => useAuth());
    expect(result.current.isLoading).toBe(false);
  });

  test("exposes signIn and signUp functions", () => {
    const { result } = renderHook(() => useAuth());
    expect(typeof result.current.signIn).toBe("function");
    expect(typeof result.current.signUp).toBe("function");
  });
});

describe("useAuth — signIn", () => {
  test("returns the action result on success", async () => {
    mockSignInAction.mockResolvedValue(SUCCESS);

    const { result } = renderHook(() => useAuth());
    let returned: any;
    await act(async () => {
      returned = await result.current.signIn("user@example.com", "password123");
    });

    expect(returned).toEqual(SUCCESS);
  });

  test("returns the action result on failure", async () => {
    mockSignInAction.mockResolvedValue(FAILURE);

    const { result } = renderHook(() => useAuth());
    let returned: any;
    await act(async () => {
      returned = await result.current.signIn("user@example.com", "wrong");
    });

    expect(returned).toEqual(FAILURE);
  });

  test("sets isLoading to true while in flight and false when done", async () => {
    let resolveAction!: (v: any) => void;
    mockSignInAction.mockReturnValue(
      new Promise((res) => { resolveAction = res; })
    );

    const { result } = renderHook(() => useAuth());

    act(() => { result.current.signIn("a@b.com", "pass"); });
    expect(result.current.isLoading).toBe(true);

    await act(async () => { resolveAction(SUCCESS); });
    expect(result.current.isLoading).toBe(false);
  });

  test("resets isLoading to false even when action throws", async () => {
    mockSignInAction.mockRejectedValue(new Error("network error"));

    const { result } = renderHook(() => useAuth());
    await act(async () => {
      await result.current.signIn("a@b.com", "pass").catch(() => {});
    });

    expect(result.current.isLoading).toBe(false);
  });

  test("does not navigate when sign-in fails", async () => {
    mockSignInAction.mockResolvedValue(FAILURE);

    const { result } = renderHook(() => useAuth());
    await act(async () => { await result.current.signIn("a@b.com", "wrong"); });

    expect(mockPush).not.toHaveBeenCalled();
  });

  test("calls signInAction with provided credentials", async () => {
    mockSignInAction.mockResolvedValue(SUCCESS);

    const { result } = renderHook(() => useAuth());
    await act(async () => { await result.current.signIn("user@example.com", "secret123"); });

    expect(mockSignInAction).toHaveBeenCalledWith("user@example.com", "secret123");
  });
});

describe("useAuth — signUp", () => {
  test("returns the action result on success", async () => {
    mockSignUpAction.mockResolvedValue(SUCCESS);

    const { result } = renderHook(() => useAuth());
    let returned: any;
    await act(async () => {
      returned = await result.current.signUp("new@example.com", "password123");
    });

    expect(returned).toEqual(SUCCESS);
  });

  test("returns the action result on failure", async () => {
    mockSignUpAction.mockResolvedValue(FAILURE);

    const { result } = renderHook(() => useAuth());
    let returned: any;
    await act(async () => {
      returned = await result.current.signUp("new@example.com", "short");
    });

    expect(returned).toEqual(FAILURE);
  });

  test("sets isLoading to true while in flight and false when done", async () => {
    let resolveAction!: (v: any) => void;
    mockSignUpAction.mockReturnValue(
      new Promise((res) => { resolveAction = res; })
    );

    const { result } = renderHook(() => useAuth());

    act(() => { result.current.signUp("a@b.com", "pass"); });
    expect(result.current.isLoading).toBe(true);

    await act(async () => { resolveAction(SUCCESS); });
    expect(result.current.isLoading).toBe(false);
  });

  test("resets isLoading to false even when action throws", async () => {
    mockSignUpAction.mockRejectedValue(new Error("network error"));

    const { result } = renderHook(() => useAuth());
    await act(async () => {
      await result.current.signUp("a@b.com", "pass").catch(() => {});
    });

    expect(result.current.isLoading).toBe(false);
  });

  test("does not navigate when sign-up fails", async () => {
    mockSignUpAction.mockResolvedValue(FAILURE);

    const { result } = renderHook(() => useAuth());
    await act(async () => { await result.current.signUp("a@b.com", "short"); });

    expect(mockPush).not.toHaveBeenCalled();
  });

  test("calls signUpAction with provided credentials", async () => {
    mockSignUpAction.mockResolvedValue(SUCCESS);

    const { result } = renderHook(() => useAuth());
    await act(async () => { await result.current.signUp("new@example.com", "securepass"); });

    expect(mockSignUpAction).toHaveBeenCalledWith("new@example.com", "securepass");
  });
});

describe("useAuth — post sign-in navigation", () => {
  beforeEach(() => {
    mockSignInAction.mockResolvedValue(SUCCESS);
    mockSignUpAction.mockResolvedValue(SUCCESS);
  });

  test("creates project from anon work and navigates to it when messages exist", async () => {
    const anonWork = {
      messages: [{ role: "user", content: "Build me a form" }],
      fileSystemData: { "/App.tsx": { type: "file", content: "<App />" } },
    };
    mockGetAnonWorkData.mockReturnValue(anonWork);
    mockCreateProject.mockResolvedValue({ id: "anon-project-id" } as any);

    const { result } = renderHook(() => useAuth());
    await act(async () => { await result.current.signIn("a@b.com", "pass"); });

    expect(mockCreateProject).toHaveBeenCalledWith(
      expect.objectContaining({
        messages: anonWork.messages,
        data: anonWork.fileSystemData,
      })
    );
    expect(mockClearAnonWork).toHaveBeenCalled();
    expect(mockPush).toHaveBeenCalledWith("/anon-project-id");
  });

  test("skips anon work and fetches projects when anon messages array is empty", async () => {
    mockGetAnonWorkData.mockReturnValue({ messages: [], fileSystemData: {} });
    mockGetProjects.mockResolvedValue([{ id: "existing-id" }] as any);

    const { result } = renderHook(() => useAuth());
    await act(async () => { await result.current.signIn("a@b.com", "pass"); });

    expect(mockCreateProject).not.toHaveBeenCalled();
    expect(mockClearAnonWork).not.toHaveBeenCalled();
    expect(mockGetProjects).toHaveBeenCalled();
    expect(mockPush).toHaveBeenCalledWith("/existing-id");
  });

  test("navigates to null anon work path: fetches and goes to most recent project", async () => {
    mockGetAnonWorkData.mockReturnValue(null);
    mockGetProjects.mockResolvedValue([
      { id: "recent-id" },
      { id: "older-id" },
    ] as any);

    const { result } = renderHook(() => useAuth());
    await act(async () => { await result.current.signIn("a@b.com", "pass"); });

    expect(mockPush).toHaveBeenCalledWith("/recent-id");
  });

  test("creates a new blank project when no anon work and no existing projects", async () => {
    mockGetAnonWorkData.mockReturnValue(null);
    mockGetProjects.mockResolvedValue([]);
    mockCreateProject.mockResolvedValue({ id: "brand-new-id" } as any);

    const { result } = renderHook(() => useAuth());
    await act(async () => { await result.current.signIn("a@b.com", "pass"); });

    expect(mockCreateProject).toHaveBeenCalledWith(
      expect.objectContaining({ messages: [], data: {} })
    );
    expect(mockPush).toHaveBeenCalledWith("/brand-new-id");
  });

  test("post sign-in navigation also works after signUp success", async () => {
    mockGetAnonWorkData.mockReturnValue(null);
    mockGetProjects.mockResolvedValue([{ id: "proj-after-signup" }] as any);

    const { result } = renderHook(() => useAuth());
    await act(async () => { await result.current.signUp("new@example.com", "password123"); });

    expect(mockPush).toHaveBeenCalledWith("/proj-after-signup");
  });

  test("does not call getProjects when anon work has messages (early return)", async () => {
    mockGetAnonWorkData.mockReturnValue({
      messages: [{ role: "user", content: "Hello" }],
      fileSystemData: {},
    });
    mockCreateProject.mockResolvedValue({ id: "p" } as any);

    const { result } = renderHook(() => useAuth());
    await act(async () => { await result.current.signIn("a@b.com", "pass"); });

    expect(mockGetProjects).not.toHaveBeenCalled();
  });
});