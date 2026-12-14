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
          ? 'bg-[#dff044] dark:bg-[#232b14] border-[#14171d] dark:border-[#dff044] text-[#101318] dark:text-[#eff5b8]'
          : 'bg-[#fff0ec] dark:bg-[#2d1614] border-[#e03a00] text-[#101318] dark:text-[#ffd6cc]'
      }`}
    >
      <div className="flex items-start gap-2.5">
        {isSuccess ? (
          <CheckCircle2 className="w-4 h-4 text-[#007a4d] dark:text-[#dff044] mt-0.5 shrink-0" />
        ) : (
          <AlertCircle className="w-4 h-4 text-[#e03a00] dark:text-[#ff7854] mt-0.5 shrink-0" />
        )}
        <span className="font-medium">{message}</span>
      </div>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss message"
          className="hover:opacity-70 shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      ) : null}
    </div>
  );
}
