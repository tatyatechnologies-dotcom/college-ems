/* Calls to the Rollcall server (server.js). Every write carries X-Rollcall: 1, which the server requires. */
export class ApiError extends Error { status: number; constructor(msg: string, status: number) { super(msg); this.status = status; } }

let onSignedOut: () => void = () => location.reload();
export const setSignedOutHandler = (fn: () => void) => { onSignedOut = fn; };

export async function api<T = any>(method: 'GET' | 'POST' | 'PATCH' | 'DELETE', url: string, body?: unknown): Promise<T> {
  const r = await fetch(url, { method, credentials: 'same-origin', cache: 'no-store', headers: { 'Content-Type': 'application/json', 'X-Rollcall': '1' }, body: body ? JSON.stringify(body) : undefined });
  let j: any = {}; try { j = await r.json(); } catch {}
  if (r.status === 401 && url !== '/api/login') { onSignedOut(); throw new ApiError('Signed out', 401); }
  if (!r.ok) throw new ApiError(j.error || `The server answered ${r.status}.`, r.status);
  return j as T;
}

export interface Me { server: 'rollcall'; user: import('./types').User | null; tz?: string; ai?: boolean }
/* Null when the page is not served by a Rollcall server (static preview, file://): the app then runs offline. */
export async function probeServer(): Promise<Me | null> {
  if (!location.protocol.startsWith('http')) return null;
  try { const r = await fetch('/api/me', { cache: 'no-store', credentials: 'same-origin' }); if (!r.ok) return null; const j = await r.json(); return j && j.server === 'rollcall' ? j : null; } catch { return null; }
}

/* Bank branch from an IFSC, district and state from a PIN code. Through the server when there is one (cached there),
   otherwise straight to the public APIs. */
export const IFSC_RE = /^[A-Z]{4}0[A-Z0-9]{6}$/, PIN_RE = /^[1-9][0-9]{5}$/;
export async function lookup(kind: 'ifsc', v: string, server: boolean): Promise<{ bank: string; branch: string; city: string; state: string }>;
export async function lookup(kind: 'pin', v: string, server: boolean): Promise<{ district: string; state: string; offices: string[] }>;
export async function lookup(kind: 'ifsc' | 'pin', v: string, server: boolean): Promise<any> {
  if (server) return api('GET', `/api/lookup/${kind}?${kind === 'ifsc' ? 'code' : 'pin'}=${encodeURIComponent(v)}`);
  const r = await fetch(kind === 'ifsc' ? `https://ifsc.razorpay.com/${v}` : `https://api.postalpincode.in/pincode/${v}`);
  if (r.status === 404) throw new Error(kind === 'ifsc' ? `No bank branch has the IFSC ${v}.` : `No post office has the PIN code ${v}.`);
  if (!r.ok) throw new Error('lookup failed');
  const j = await r.json();
  if (kind === 'ifsc') return { bank: j.BANK || '', branch: j.BRANCH || '', city: j.CITY || '', state: j.STATE || '' };
  const po = (j[0] && j[0].Status === 'Success' && j[0].PostOffice) || []; if (!po.length) throw new Error(`No post office has the PIN code ${v}.`);
  return { district: po[0].District, state: po[0].State, offices: po.map((o: any) => o.Name) };
}
export const lookupFail = (e: Error) => (/^No /.test(e.message) ? e.message : 'Couldn’t look this up right now. Fill it in by hand.');
