'use client';
/* Small read cache for server-only lists (users, device status). Components read with useApi(url); after a change
   call refresh(url). Returns { data, error } — data is undefined while loading. Offline (no server) pass null. */
import { useSyncExternalStore, useEffect } from 'react';
import { api } from './api';

type Entry = { data?: any; error?: string; at: number; loading?: boolean };
const cache = new Map<string, Entry>(); const ls = new Set<() => void>();
let snap = 0; const emit = () => { snap++; ls.forEach(l => l()); };
const sub = (l: () => void) => { ls.add(l); return () => { ls.delete(l); }; };

async function load(url: string) {
  const e = cache.get(url); if (e?.loading) return;
  cache.set(url, { ...(e || { at: 0 }), loading: true });
  try { const data = await api('GET', url); cache.set(url, { data, at: Date.now() }); }
  catch (err: any) { cache.set(url, { ...(cache.get(url) || { at: 0 }), loading: false, error: err.message }); }
  emit();
}
export function refresh(url: string) { cache.delete(url); emit(); }

export function useApi<T = any>(url: string | null): { data: T | undefined; error?: string } {
  useSyncExternalStore(sub, () => snap, () => snap);
  const e = url ? cache.get(url) : undefined;
  useEffect(() => { if (url && !cache.get(url)) load(url); });
  return { data: e?.data as T | undefined, error: e?.error };
}
