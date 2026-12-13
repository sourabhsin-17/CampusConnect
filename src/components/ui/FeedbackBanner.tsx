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
      className={`flex items-start justify-between gap-3 border px-4 py-3 text-sm ${
        isSuccess
          ? 'bg-[#e9ff32] border-[#101010] text-[#101010]'
          : 'bg-[#fff0ec] border-[#ff3d00] text-[#101010]'
      }`}
    >
      <div className="flex items-start gap-2.5">
        {isSuccess ? (
          <CheckCircle2 className="w-4 h-4 text-[#008253] mt-0.5 shrink-0" />
        ) : (
          <AlertCircle className="w-4 h-4 text-[#ff3d00] mt-0.5 shrink-0" />
        )}
        <span className="font-medium">{message}</span>
      </div>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss message"
          className="text-[#101010] hover:opacity-70 shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      ) : null}
    </div>
  );
}
