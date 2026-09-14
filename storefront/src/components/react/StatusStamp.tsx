import React from 'react';

type Status = 'pending' | 'accepted' | 'ready' | 'completed' | 'rejected' | 'canceled';

const STYLES: Record<Status, { border: string; text: string; bg: string; label: string }> = {
  pending: { border: 'border-gold', text: 'text-gold', bg: 'bg-gold/5', label: 'Pending' },
  accepted: { border: 'border-primary', text: 'text-primary', bg: 'bg-primary/5', label: 'Accepted' },
  ready: { border: 'border-primary', text: 'text-primary', bg: 'bg-primary/5', label: 'Ready' },
  completed: { border: 'border-forest-deep', text: 'text-forest-deep', bg: 'bg-forest-deep/5', label: 'Delivered' },
  rejected: { border: 'border-rust', text: 'text-rust', bg: 'bg-rust/5', label: 'Rejected' },
  canceled: { border: 'border-rust', text: 'text-rust', bg: 'bg-rust/5', label: 'Canceled' },
};

interface Props {
  status: string;
  size?: 'sm' | 'lg';
}

// A sharp-edged status badge — a bordered square block for the large
// order-detail variant, a compact pill for list rows. Color is the only
// signal (no rotation/stamp gimmicks), so status reads at a glance.
const StatusStamp: React.FC<Props> = ({ status, size = 'sm' }) => {
  const style = STYLES[status as Status] ?? STYLES.pending;

  if (size === 'lg') {
    return (
      <div className={`flex h-20 w-20 shrink-0 flex-col items-center justify-center border-2 ${style.border} ${style.bg}`}>
        <span className={`px-1 text-center text-xs font-bold uppercase leading-tight tracking-wide ${style.text}`}>
          {style.label}
        </span>
      </div>
    );
  }

  return (
    <span
      className={`inline-flex items-center border px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${style.border} ${style.text} ${style.bg}`}
    >
      {style.label}
    </span>
  );
};

export default StatusStamp;
