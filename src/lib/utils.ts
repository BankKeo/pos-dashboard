import { format, formatDistanceToNow, isValid, parseISO } from 'date-fns';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean).slice(0, 2);

  if (parts.length === 0) {
    return '?';
  }

  return parts.map((part) => part.charAt(0).toUpperCase()).join('');
}

function toDate(value: string | Date | null | undefined): Date | null {
  if (!value) {
    return null;
  }

  const date = value instanceof Date ? value : parseISO(value);

  return isValid(date) ? date : null;
}

export function formatDate(value: string | Date | null | undefined, fallback = '—'): string {
  const date = toDate(value);

  return date ? format(date, 'MMM d, yyyy') : fallback;
}

export function formatDateTime(value: string | Date | null | undefined, fallback = '—'): string {
  const date = toDate(value);

  return date ? format(date, 'MMM d, yyyy · HH:mm') : fallback;
}

export function formatRelative(
  value: string | Date | null | undefined,
  fallback = 'Never',
): string {
  const date = toDate(value);

  return date ? formatDistanceToNow(date, { addSuffix: true }) : fallback;
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-US').format(value);
}
