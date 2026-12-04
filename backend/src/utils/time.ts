import crypto from 'node:crypto';

export function formatTimeNow(date = new Date()): string {
  return date.toTimeString().slice(0, 5);
}

export function formatDateLabel(date = new Date()): string {
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTimeNow(date = new Date()): string {
  return `${formatDateLabel(date)} ${formatTimeNow(date)}`;
}

export function generateShortId(prefix: string): string {
  const num = crypto.randomInt(1000, 9999);
  return `${prefix}-${num}`;
}
