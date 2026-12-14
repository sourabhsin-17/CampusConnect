import { X } from 'lucide-react';
import React, { useEffect } from 'react';

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  maxWidthClass = 'max-w-lg',
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidthClass?: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#101318]/70"
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full ${maxWidthClass} bg-[#eef2f8] dark:bg-[#1b2029] text-[#101318] dark:text-[#ebeef4] border-2 border-[#14171d] dark:border-white/30 shadow-[6px_6px_0_#14171d] dark:shadow-[6px_6px_0_#dff044] overflow-hidden max-h-[90vh] flex flex-col`}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#14171d] dark:border-white/20 bg-[#dce2ec] dark:bg-[#14171d]">
          <div>
            <h2 className="font-display text-lg font-bold">{title}</h2>
            {subtitle ? <p className="text-xs text-[#424a57] dark:text-[#a4acb9] mt-0.5">{subtitle}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 border border-[#14171d] dark:border-white/25 bg-[#eef2f8] dark:bg-[#1b2029] text-[#101318] dark:text-[#ebeef4] hover:bg-[#dff044] hover:text-[#101318] step-transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
