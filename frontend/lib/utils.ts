import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatTime(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(2)}s`;
}

export function getVerdictColor(verdict: string): string {
  const colors: Record<string, string> = {
    AC: 'text-green-600',
    WA: 'text-red-600',
    TLE: 'text-orange-600',
    MLE: 'text-orange-600',
    RE: 'text-red-600',
    CE: 'text-yellow-600',
  };
  return colors[verdict] || 'text-gray-600';
}

export function getDifficultyColor(difficulty: string): string {
  const colors: Record<string, string> = {
    Easy: 'text-green-600',
    Medium: 'text-yellow-600',
    Hard: 'text-red-600',
  };
  return colors[difficulty] || 'text-gray-600';
}
