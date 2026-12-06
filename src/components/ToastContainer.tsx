import { CheckCircle2, Info, Trash2, X } from 'lucide-react';
import type { ToastMessage } from '../types';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none fixed top-16 right-4 left-4 z-50 flex flex-col items-end gap-2 sm:left-auto sm:w-80 md:top-20 md:right-6"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.tone === 'danger'
            ? Trash2
            : toast.tone === 'info'
              ? Info
              : CheckCircle2;
        const accentClass =
          toast.tone === 'danger'
            ? 'text-red-600 dark:text-red-400'
            : toast.tone === 'info'
              ? 'text-sky-600 dark:text-sky-400'
              : 'text-teal-700 dark:text-teal-400';

        return (
          <div
            key={toast.id}
            role="status"
            className="pointer-events-auto flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 shadow-lg dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Icon className={`h-4 w-4 shrink-0 ${accentClass}`} aria-hidden="true" />
              <span className="truncate font-medium">{toast.title}</span>
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label={`Dismiss notification: ${toast.title}`}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
