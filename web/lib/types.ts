/* The shape of Rollcall's shared state. It matches what server.js stores and syncs. */
export type Tone = 'g' | 'o' | 'r' | 'p' | 'b' | 't' | 'n';
export type Cat = 'Teaching' | 'Non-teaching' | 'Support';
export type Src = 'face' | 'card' | 'mobile' | 'manual';

export interface Bank { acct: string; ifsc: string; bank: string; branch: string }
export interface Employee {
  id: string; code: number; name: string; dept: string; desig: string; cat: Cat; campus: string; shift: string;
  salaryType: 'monthly' | 'hourly'; salary: number; payGroup: string; doj: string;
  phone: string; email: string; gender: string; weekOff: number[]; face: boolean; card: string; method: string;
  perms: { mobile: boolean; geo: boolean; autoOut: boolean };
  pf: boolean; esi: boolean; status: 'active' | 'inactive';
  address?: string; pin?: string; city?: string; state?: string; bank?: Bank | null;
}
export interface AttRec { in?: string; out?: string; brk?: number; src?: Src; leave?: string; onBreak?: boolean; prevNight?: boolean }
export interface Shift { id: string; name: string; start: string; end: string; color: Tone; note: string }
export interface Campus { id: string; name: string; geo: boolean; radius: number; lat: number | null; lng: number | null }
export interface LeaveType { id: string; name: string; quota: number; alloc: string; carry: string; paid: boolean; who: string }
export interface Holiday { date: string; name: string; on: boolean }
export type Request =
  | { id: string; kind: 'leave'; emp: string; type: string; from: string; to: string; reason: string; status: ReqStatus; on: string }
  | { id: string; kind: 'regularise'; emp: string; date: string; in: string; out: string; reason: string; status: ReqStatus; on: string }
  | { id: string; kind: 'advance'; emp: string; amount: number; reason: string; status: ReqStatus; on: string };
export type ReqStatus = 'pending' | 'approved' | 'rejected';
export interface Loan { id: string; emp: string; name: string; type: 'Loan' | 'Advance'; amount: number; emi: number; paid: number; date: string }
export interface Run { month: string; count: number; net: number; on: string; paid: string; slips: Record<string, { net: number }> }
export interface Announcement { id: string; title: string; body: string; cat: string; audience: string; status: 'Published' | 'Draft'; on: string }
export interface Device { id: string; name: string; kind: string; campus: string; online: boolean; sync: number; pending: number; sn?: string }
export interface Role { id: string; name: string; users: number; p: Record<string, string> }
export interface LogEntry { t: number; who: string; what: string }

export interface State {
  v: 1;
  college: { name: string; short: string; address: string; phone: string; email: string; year: string };
  campuses: Campus[]; shifts: Shift[]; leaveTypes: LeaveType[]; holidays: Holiday[]; employees: Employee[];
  att: Record<string, Record<string, AttRec>>;
  requests: Request[]; loans: Loan[]; runs: Run[]; announcements: Announcement[]; log: LogEntry[]; devices: Device[];
  rules: { fullHours: number; halfHours: number; grace: number; lateAllowed: number; latePenalty: number; autoPunchOut: boolean; otForSupport: boolean };
  statutory: { pf: boolean; esi: boolean; pt: boolean; lwf: boolean; gratuity: boolean; tds: boolean };
  payslip: { autoRelease: boolean; showLoan: boolean; showLeave: boolean };
  roles: Role[]; modules?: string[]; nextCode: number;
  touched?: boolean; seedDay?: string;
}

/* What every domain function needs: the state plus the college's clock. */
export interface Ctx { S: State; today: string; now: number }

export interface User { id: number; name: string; email: string; role: string; emp: string | null; active?: boolean }
