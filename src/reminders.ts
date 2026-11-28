import { Reminder } from './api';
import { hourLabel, MONTHS, ordinal, shortDate, WEEKDAYS } from './format';

const pad = (n: number) => String(n).padStart(2, '0');
export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const ym = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
const daysIn = (y: number, m: number) => new Date(y, m + 1, 0).getDate();
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const dayDiff = (a: Date, b: Date) => Math.round((startOfDay(a).getTime() - startOfDay(b).getTime()) / 864e5);

export type ReminderState = {
  period: string;
  due: Date;
  late: number;
  done: boolean;
  expired: boolean;
  canMark: boolean;
  status: string;
  schedule: string;
};

export function scheduleText(r: Reminder): string {
  const at = hourLabel(r.hour == null ? 9 : Number(r.hour));
  if (r.kind === 'monthly') return `Every month on the ${ordinal(Number(r.day) || 1)} · ${at}`;
  if (r.kind === 'weekly') return `Every ${WEEKDAYS[Number(r.day) || 0]} · ${at}`;
  if (r.kind === 'daily') return `Every day · ${at}`;
  const d = r.date ? new Date(`${r.date}T00:00:00`) : null;
  return d && !isNaN(d.getTime()) ? `Once on ${shortDate(d)} · ${at}` : `Once · ${at}`;
}

export function reminderState(r: Reminder, now = new Date()): ReminderState {
  const today = startOfDay(now);
  let due = today;
  let period = ymd(today);
  if (r.kind === 'monthly') {
    const dayWanted = Number(r.day) || 1;
    const thisDue = new Date(now.getFullYear(), now.getMonth(), Math.min(dayWanted, daysIn(now.getFullYear(), now.getMonth())));
    if (dayDiff(today, thisDue) > 2) {
      const y = now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear();
      const m = (now.getMonth() + 1) % 12;
      due = new Date(y, m, Math.min(dayWanted, daysIn(y, m)));
    } else {
      due = thisDue;
    }
    period = ym(due);
  } else if (r.kind === 'weekly') {
    const wanted = Number(r.day) || 0;
    const ahead = (wanted - now.getDay() + 7) % 7;
    due = new Date(today.getFullYear(), today.getMonth(), today.getDate() + ahead);
    period = ymd(due);
  } else if (r.kind === 'once') {
    const d = r.date ? new Date(`${r.date}T00:00:00`) : null;
    due = d && !isNaN(d.getTime()) ? d : today;
    period = r.date || ymd(due);
  }
  const late = dayDiff(today, due);
  const done = r.lastDone === period;
  const expired = r.kind === 'once' && late > 2;
  let status: string;
  if (done) status = r.kind === 'monthly' ? `Paid for ${MONTHS[due.getMonth()]}` : r.kind === 'once' ? 'Done' : 'Done for now';
  else if (expired) status = 'Expired';
  else if (late > 0) status = `Overdue by ${late} day${late === 1 ? '' : 's'}`;
  else if (late === 0) status = `Due today at ${hourLabel(r.hour == null ? 9 : Number(r.hour))}`;
  else if (late === -1) status = 'Due tomorrow';
  else status = `In ${-late} days · ${shortDate(due)}`;
  return { period, due, late, done, expired, canMark: !done && !expired, status, schedule: scheduleText(r) };
}

export function sortReminders(list: Reminder[], now = new Date()): Reminder[] {
  const rank = (r: Reminder) => {
    const s = reminderState(r, now);
    if (s.expired) return 1e6;
    if (s.done) return 1e5 - s.late;
    return -s.late;
  };
  return [...list].sort((a, b) => rank(a) - rank(b));
}
