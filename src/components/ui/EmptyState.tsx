import type { LucideIcon } from 'lucide-react';
import React from 'react';

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="surface-card p-10 text-center flex flex-col items-center justify-center">
      <div className="w-11 h-11 border border-[#101010] bg-[#e9ff32] text-[#101010] flex items-center justify-center mb-4">
        <Icon className="w-5 h-5" />
      </div>
      <h3 className="font-display text-base font-bold text-[#101010]">{title}</h3>
      <p className="text-sm text-[#52514b] mt-1.5 max-w-md">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
