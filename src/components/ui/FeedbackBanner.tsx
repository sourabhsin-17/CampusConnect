import { AlertCircle, CheckCircle2, X } from 'lucide-react';

export function FeedbackBanner({
  type,
  message,
  onDismiss,
}: {
  type: 'success' | 'error';
  message: string;
  onDismiss?: () => void;
}) {
  if (!message) return null;

  const isSuccess = type === 'success';
  return (
    <div
      role="status"
      className={`flex items-start justify-between gap-3 rounded-lg border px-4 py-3 text-sm ${
        isSuccess
          ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
          : 'bg-red-50 border-red-200 text-red-900'
      }`}
    >
      <div className="flex items-start gap-2.5">
        {isSuccess ? (
          <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
        ) : (
          <AlertCircle className="w-4 h-4 text-red-600 mt-0.5 shrink-0" />
        )}
        <span>{message}</span>
      </div>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss message"
          className="text-slate-500 hover:text-slate-800 shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      ) : null}
    </div>
  );
}
