import { getKey, getUrl, KEY_HEADER } from './store';

export type Money = {
  p2pBest: number | null;
  p2pMedian: number | null;
  p2pAds: number;
  usdEgp: number | null;
  gbpEgp: number | null;
  eurEgp: number | null;
  p2pPremiumPct: number | null;
  slc: { usd: number; change24h: number | null } | null;
  gold: { spotUsdOz: number; g24: number; g21: number } | null;
};

export type Weather = {
  place: string;
  max: number;
  min: number;
  feelsMax: number;
  feelsMin: number;
  rainPct: number | null;
  windMax: number | null;
  uv: number | null;
  deltaVsYesterday: number | null;
  dress: string;
  morningFeels: number | null;
  eveningFeels: number | null;
  tomorrow: { max: number; min: number; rainPct: number | null } | null;
};

export type Email = {
  src: string;
  id: string;
  from: string;
  subject: string;
  snippet: string;
  unread: boolean;
  important: boolean;
  ts: number;
};

export type Job = {
  ref: string;
  title: string;
  company: string;
  url: string;
  location: string;
  salary: string | null;
  isNew: boolean;
  ageHours: number | null;
};

export type HubData = {
  generatedAt: string;
  day: { label: string; type: string; shiftEnd: string; homeBy: string | null };
  inbox?: { count: number; unread: number; emails: Email[]; visits: number | null } | null;
  weather?: Weather | null;
  money?: Money | null;
  jobs?: Job[];
  errors: string[];
};

export type Home = { data: HubData; salaryGbp: number; slcHolding: number };

export type Reminder = {
  id: number;
  text: string;
  kind: 'monthly' | 'weekly' | 'daily' | 'once';
  day: number | null;
  date: string | null;
  hour: number | null;
  lastSent: string | null;
  lastDone: string | null;
};

export type Memory = { id: number; fact: string; category: string | null; createdAt: string };

export type Message = { id: number; role: 'user' | 'assistant'; text: string; at: string };

export class ApiError extends Error {}

async function call<T>(action: string, payload: Record<string, unknown> = {}, timeoutMs = 120000): Promise<T> {
  const [url, key] = await Promise.all([getUrl(), getKey()]);
  if (!key) throw new ApiError('Add your app key in Settings first.');
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', [KEY_HEADER]: key },
      body: JSON.stringify({ action, ...payload }),
      signal: ctrl.signal,
    });
  } catch (e) {
    throw new ApiError(ctrl.signal.aborted ? 'The agent took too long to answer.' : 'Could not reach your n8n. Check your connection.');
  } finally {
    clearTimeout(timer);
  }
  if (res.status === 401 || res.status === 403) throw new ApiError('The app key was rejected. Check it in Settings.');
  if (res.status === 404) throw new ApiError('The App API workflow is not published, or the URL is wrong.');
  let body: { ok?: boolean; error?: string } & Record<string, unknown>;
  try {
    body = await res.json();
  } catch {
    throw new ApiError(`n8n answered with HTTP ${res.status} and no JSON.`);
  }
  if (!res.ok || body.ok === false) throw new ApiError(String(body.error || `HTTP ${res.status}`));
  return body as T;
}

export const api = {
  home: () => call<{ data: HubData; salaryGbp: number; slcHolding: number }>('home'),
  chat: (text: string) => call<{ reply: string }>('chat', { text }),
  history: () => call<{ items: Message[] }>('history', {}, 30000).then((r) => r.items),
  reminders: () => call<{ items: Reminder[] }>('reminders', {}, 30000).then((r) => r.items),
  addReminder: (r: { text: string; kind: string; day: number; date: string; hour: number }) =>
    call<{ items: Reminder[] }>('reminder_add', r, 30000).then((x) => x.items),
  doneReminder: (id: number, period: string) => call<{ items: Reminder[] }>('reminder_done', { id, period }, 30000).then((x) => x.items),
  deleteReminder: (id: number) => call<{ items: Reminder[] }>('reminder_delete', { id }, 30000).then((x) => x.items),
  memories: () => call<{ items: Memory[] }>('memories', {}, 30000).then((r) => r.items),
  addMemory: (fact: string, category: string) => call<{ items: Memory[] }>('memory_add', { fact, category }, 30000).then((x) => x.items),
  deleteMemory: (id: number) => call<{ items: Memory[] }>('memory_delete', { id }, 30000).then((x) => x.items),
};
