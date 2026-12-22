/** Small amounts keep their precision: a model call often costs a fraction of a cent. */
export function formatUsd(value: number) {
  if (value === 0) {
    return '$0.00';
  }

  if (Number(value.toFixed(4)) < 0.01) {
    return `$${value.toFixed(4)}`;
  }

  if (value < 1) {
    const precise = value.toFixed(3);

    return `$${precise.endsWith('0') ? value.toFixed(2) : precise}`;
  }

  return `$${value.toFixed(2)}`;
}

const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });

export const formatTokens = (value: number) => compact.format(value);

export function formatDuration(ms: number) {
  if (ms < 1_000) {
    return `${ms} ms`;
  }

  const seconds = ms / 1_000;

  if (seconds < 60) {
    return `${seconds.toFixed(seconds < 10 ? 1 : 0)} s`;
  }

  return `${Math.floor(seconds / 60)} min ${Math.round(seconds % 60)} s`;
}

export function runDuration(createdAt: string, finishedAt: string | null, now = Date.now()) {
  const end = finishedAt ? new Date(finishedAt).getTime() : now;

  return formatDuration(Math.max(0, end - new Date(createdAt).getTime()));
}
