// Two-tier auth:
//   - Viewer: a shared VIEWER_PASSWORD gates the whole site. Without it
//     nobody sees task names, client names, or assignees. Scraping/SEO
//     indexing is impossible because every page is behind this.
//   - Admin: a separate ADMIN_PASSWORD still gates /admin. Having the
//     viewer cookie doesn't grant admin; you need to sign in again.
// Both cookies are HMAC-SHA256 signed with ADMIN_SECRET (no external deps).

import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "bsw_admin";
const VIEWER_COOKIE_NAME = "bsw_viewer";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days

function secret(): string {
  const s = process.env.ADMIN_SECRET;
  if (!s || s.length < 16) {
    throw new Error("ADMIN_SECRET env var is missing or too short (>=16 chars)");
  }
  return s;
}

function sign(value: string): string {
  return createHmac("sha256", secret()).update(value).digest("hex");
}

export function checkPassword(input: string): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false;
  const a = Buffer.from(input);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function makeSessionToken(): string {
  const issuedAt = Math.floor(Date.now() / 1000).toString(36);
  return `${issuedAt}.${sign(issuedAt)}`;
}

export function verifySessionToken(token: string | undefined): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [issuedAt, mac] = parts;
  if (sign(issuedAt) !== mac) return false;
  const issuedAtSec = parseInt(issuedAt, 36);
  if (!Number.isFinite(issuedAtSec)) return false;
  const nowSec = Math.floor(Date.now() / 1000);
  return nowSec - issuedAtSec < MAX_AGE_SECONDS;
}

export function setAdminCookie(token: string) {
  cookies().set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export function clearAdminCookie() {
  cookies().delete(COOKIE_NAME);
}

export function readAdminCookie(): string | undefined {
  return cookies().get(COOKIE_NAME)?.value;
}

export function isAdmin(): boolean {
  return verifySessionToken(readAdminCookie());
}

// ---------- Viewer tier ----------

export function checkViewerPassword(input: string): boolean {
  const expected = process.env.VIEWER_PASSWORD;
  if (!expected) return false;
  const a = Buffer.from(input);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function setViewerCookie(token: string) {
  cookies().set(VIEWER_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export function readViewerCookie(): string | undefined {
  return cookies().get(VIEWER_COOKIE_NAME)?.value;
}

export function isViewer(): boolean {
  // Admin implies viewer — someone who signed in as admin shouldn't be
  // bumped to a viewer login.
  if (isAdmin()) return true;
  return verifySessionToken(readViewerCookie());
}

export function clearViewerCookie() {
  cookies().delete(VIEWER_COOKIE_NAME);
}
