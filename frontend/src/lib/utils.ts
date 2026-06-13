import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { formatDistanceToNow, format } from 'date-fns';

export function cn(...inputs: ClassValue[]) { return twMerge(clsx(inputs)); }
export const timeAgo = (d: string) => formatDistanceToNow(new Date(d), { addSuffix: true });
export const formatDate = (d: string) => format(new Date(d), 'dd MMM yyyy');
export const formatDateTime = (d: string) => format(new Date(d), 'dd MMM yyyy, HH:mm');
export const truncate = (s: string, n: number) => s.length > n ? s.slice(0, n) + '…' : s;
export const totalBOM = (items: Array<{ unit_cost: number; quantity: number }>) =>
  items.reduce((s, i) => s + Number(i.unit_cost) * i.quantity, 0);
export const formatCurrency = (amount: number, currency = 'INR') =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency, maximumFractionDigits: 2 }).format(amount);
export const priorityColor: Record<string, string> = {
  low: 'text-text-muted', medium: 'text-indigo', high: 'text-amber', critical: 'text-danger',
};
export const statusColor: Record<string, string> = {
  backlog: 'bg-text-muted/20 text-text-muted',
  in_progress: 'bg-indigo/20 text-indigo',
  in_review: 'bg-amber/20 text-amber',
  done: 'bg-success/20 text-success',
};
export const severityColor: Record<string, string> = {
  critical: 'text-danger border-danger/30 bg-danger/10',
  warning:  'text-amber border-amber/30 bg-amber/10',
  suggestion: 'text-indigo border-indigo/30 bg-indigo/10',
};
export const severityIcon: Record<string, string> = { critical: '🔴', warning: '🟡', suggestion: '🔵' };
