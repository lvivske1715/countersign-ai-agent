/** Formatting in the workspace's timezone, so everyone sees the clinic's or office's local time. */
export function formatInZone(
  value: string | Date,
  timeZone: string,
  options: Intl.DateTimeFormatOptions,
) {
  return new Intl.DateTimeFormat('en-GB', { timeZone, ...options }).format(new Date(value));
}

/** YYYY-MM-DD of `value` in `timeZone`. */
export function dayKey(value: string | Date, timeZone: string) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(value));
}

const DAY_MS = 86_400_000;

/** Whole days from today (in `timeZone`) to a YYYY-MM-DD date. */
export function daysFromToday(date: string, timeZone: string) {
  const today = Date.parse(dayKey(new Date(), timeZone));

  return Math.round((Date.parse(date) - today) / DAY_MS);
}

export function relativeDay(date: string, timeZone: string) {
  const diff = daysFromToday(date, timeZone);

  if (diff === 0) {
    return 'Today';
  }

  if (diff === 1) {
    return 'Tomorrow';
  }

  if (diff === -1) {
    return 'Yesterday';
  }

  if (diff < 0) {
    return `${-diff} days overdue`;
  }

  if (diff < 7) {
    return `In ${diff} days`;
  }

  return formatInZone(`${date}T12:00:00Z`, 'UTC', { day: 'numeric', month: 'short' });
}

const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

export function timeAgo(value: string | Date) {
  const seconds = (new Date(value).getTime() - Date.now()) / 1000;
  const abs = Math.abs(seconds);

  if (abs < 60) {
    return 'just now';
  }

  if (abs < 3600) {
    return relative.format(Math.round(seconds / 60), 'minute');
  }

  if (abs < 86_400) {
    return relative.format(Math.round(seconds / 3600), 'hour');
  }

  return relative.format(Math.round(seconds / 86_400), 'day');
}
