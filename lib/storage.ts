"use client";

/**
 * Thin persistence layer for the Man Power Planning app.
 *
 * The original prototype used a hosted `window.storage` key/value API. In this
 * app we persist to the browser's localStorage instead, wrapped in the same
 * async shape so the rest of the app can `await` reads/writes without caring
 * where the data physically lives. Swap this module out for a real backend
 * (a Next.js Route Handler + database) later without touching call sites.
 */

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

export async function storageGet(key: string): Promise<string | null> {
  if (!isBrowser()) return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export async function storageSet(key: string, value: string): Promise<boolean> {
  if (!isBrowser()) return false;
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch (e) {
    console.error("storage set failed", key, e);
    return false;
  }
}

export async function storageDelete(key: string): Promise<boolean> {
  if (!isBrowser()) return false;
  try {
    window.localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

export async function storageGetJSON<T>(key: string, fallback: T): Promise<T> {
  const raw = await storageGet(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function storageSetJSON<T>(key: string, value: T): Promise<boolean> {
  return storageSet(key, JSON.stringify(value));
}

/** Storage key builders, kept in one place so the schema is easy to audit. */
export const storageKeys = {
  sitesList: () => "mpp:sites-list",
  siteData: (site: string) => `mpp:site-data:${site}`,
  siteHistory: (site: string) => `mpp:site-history:${site}`,
  mutasiList: () => "mpp:mutasi-list",
  mutasiHistory: () => "mpp:mutasi-history",
  rekrutmenList: () => "mpp:rekrutmen-list",
  rekrutmenHistory: () => "mpp:rekrutmen-history",
};
