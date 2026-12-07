'use client';
import { useSyncExternalStore, useCallback } from 'react';
import { store, toastStore, type Session } from './store';
import type { Ctx } from './types';

/* State plus clock. Only call inside the signed-in app, where the store is ready. */
export function useCtx(): Ctx {
  const c = useSyncExternalStore(store.sub, store.get, store.get);
  if (!c) throw new Error('useCtx used before the store was ready');
  return c;
}
export const useSession = (): Session => useSyncExternalStore(store.session.sub, store.session.get, store.session.get);
export const useToasts = () => useSyncExternalStore(toastStore.sub, toastStore.get, toastStore.get);
export const useMutate = () => useCallback(store.mutate.bind(store), []);

/* Can the signed-in user see a module? Offline everyone can. */
export const VIEW_MOD: Record<string, string> = { dashboard: 'Attendance', employees: 'Employees', attendance: 'Attendance', shifts: 'Shifts & roster', leave: 'Leave & holidays', approvals: 'Approvals', payroll: 'Payroll', loans: 'Loans & advances', idcards: 'ID cards & devices', notices: 'Announcements', letters: 'Employees', reports: 'Reports', roles: 'Settings', activity: 'Settings', setup: 'Settings' };
export const ROLE_NAMES: Record<string, string> = { principal: 'Principal', hr: 'HR Administrator', accounts: 'Accounts Officer', hod: 'Head of Department', staff: 'Staff (self-service)' };
export function useAllowed() {
  const s = useSession(); const c = useSyncExternalStore(store.sub, store.get, store.get);
  return useCallback((v: string) => {
    if (s.mode !== 'server' || !s.me || !c) return true;
    if (s.me.role === 'staff') return v === 'staffapp';
    if (v === 'staffapp') return true;
    const r = c.S.roles.find(x => x.id === s.me!.role);
    return !!(r && (r.p[VIEW_MOD[v]] || '').includes('v'));
  }, [s, c]);
}
