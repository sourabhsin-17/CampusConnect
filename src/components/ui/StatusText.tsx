import { AlertCircle, CheckCircle2, Clock, XCircle } from 'lucide-react';

type StatusVariant = 'success' | 'warning' | 'danger' | 'neutral' | 'info';

const VARIANT_CLASSES: Record<StatusVariant, string> = {
  success: 'text-[#007a4d] dark:text-[#4ade80]',
  warning: 'text-[#9a5b00] dark:text-[#fbbf24]',
  danger: 'text-[#e03a00] dark:text-[#ff7854]',
  info: 'text-[#0047ff] dark:text-[#7aa7ff]',
  neutral: 'text-[#424a57] dark:text-[#a4acb9]',
};

export function StatusText({
  variant,
  label,
  className = '',
}: {
  variant: StatusVariant;
  label: string;
  className?: string;
}) {
  const Icon =
    variant === 'success'
      ? CheckCircle2
      : variant === 'warning'
        ? Clock
        : variant === 'danger'
          ? XCircle
          : AlertCircle;

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-mono font-semibold whitespace-nowrap ${VARIANT_CLASSES[variant]} ${className}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
