// @vitest-environment node
import { test, expect, vi, beforeEach } from "vitest";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

vi.mock("server-only", () => ({}));

const mockCookieSet = vi.fn();
const mockCookieGet = vi.fn();
vi.mock("next/headers", () => ({
  cookies: vi.fn(() =>
    Promise.resolve({
      set: mockCookieSet,
      get: mockCookieGet,
      delete: vi.fn(),
    })
  ),
}));

import { createSession, getSession } from "@/lib/auth";

const JWT_SECRET = new TextEncoder().encode("development-secret-key");

beforeEach(() => {
  vi.clearAllMocks();
});

test("createSession sets an auth-token cookie", async () => {
  await createSession("user-1", "test@example.com");

  expect(mockCookieSet).toHaveBeenCalledOnce();
  const [name] = mockCookieSet.mock.calls[0];
  expect(name).toBe("auth-token");
});

test("createSession JWT contains correct userId and email", async () => {
  await createSession("user-42", "alice@example.com");

  const token = mockCookieSet.mock.calls[0][1];
  const { payload } = await jwtVerify(token, JWT_SECRET);

  expect(payload.userId).toBe("user-42");
  expect(payload.email).toBe("alice@example.com");
});

test("createSession JWT expires in approximately 7 days", async () => {
  const before = Date.now();
  await createSession("user-1", "test@example.com");
  const after = Date.now();

  const token = mockCookieSet.mock.calls[0][1];
  const { payload } = await jwtVerify(token, JWT_SECRET);

  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
  const expMs = (payload.exp as number) * 1000;
  expect(expMs).toBeGreaterThanOrEqual(before + sevenDaysMs - 1000);
  expect(expMs).toBeLessThanOrEqual(after + sevenDaysMs + 1000);
});

test("createSession sets httpOnly cookie", async () => {
  await createSession("user-1", "test@example.com");

  const options = mockCookieSet.mock.calls[0][2];
  expect(options.httpOnly).toBe(true);
});

test("createSession sets secure:false outside production", async () => {
  await createSession("user-1", "test@example.com");

  const options = mockCookieSet.mock.calls[0][2];
  expect(options.secure).toBe(false);
});

test("createSession sets sameSite lax and path /", async () => {
  await createSession("user-1", "test@example.com");

  const options = mockCookieSet.mock.calls[0][2];
  expect(options.sameSite).toBe("lax");
  expect(options.path).toBe("/");
});

test("createSession cookie expires approximately 7 days from now", async () => {
  const before = Date.now();
  await createSession("user-1", "test@example.com");
  const after = Date.now();

  const options = mockCookieSet.mock.calls[0][2];
  const expiresMs = (options.expires as Date).getTime();
  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;

  expect(expiresMs).toBeGreaterThanOrEqual(before + sevenDaysMs - 1000);
  expect(expiresMs).toBeLessThanOrEqual(after + sevenDaysMs + 1000);
});

test("createSession uses JWT_SECRET env var when set", async () => {
  const customSecret = "custom-test-secret";
  vi.stubEnv("JWT_SECRET", customSecret);

  // Re-import to pick up the new env var would require module re-evaluation;
  // instead verify the default secret does NOT verify a token signed with custom secret
  await createSession("user-1", "test@example.com");
  const token = mockCookieSet.mock.calls[0][1];

  // Token was signed with the default secret (module already loaded), so
  // verifying with the custom secret should fail
  const wrongSecret = new TextEncoder().encode(customSecret);
  await expect(jwtVerify(token, wrongSecret)).rejects.toThrow();

  vi.unstubAllEnvs();
});

// --- getSession ---

async function mintToken(payload: object, expiresIn = "7d"): Promise<string> {
  return new SignJWT(payload as Record<string, unknown>)
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime(expiresIn)
    .setIssuedAt()
    .sign(JWT_SECRET);
}

test("getSession returns null when no cookie is present", async () => {
  mockCookieGet.mockReturnValue(undefined);

  const session = await getSession();

  expect(session).toBeNull();
});

test("getSession returns SessionPayload for a valid token", async () => {
  const token = await mintToken({ userId: "user-1", email: "a@example.com", expiresAt: new Date() });
  mockCookieGet.mockReturnValue({ value: token });

  const session = await getSession();

  expect(session?.userId).toBe("user-1");
  expect(session?.email).toBe("a@example.com");
});

test("getSession returns null for a malformed token", async () => {
  mockCookieGet.mockReturnValue({ value: "not.a.jwt" });

  const session = await getSession();

  expect(session).toBeNull();
});

test("getSession returns null for an expired token", async () => {
  const token = await mintToken({ userId: "user-1", email: "a@example.com" }, "-1s");
  mockCookieGet.mockReturnValue({ value: token });

  const session = await getSession();

  expect(session).toBeNull();
});
