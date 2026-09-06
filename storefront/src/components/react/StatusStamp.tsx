import React from 'react';

type Status = 'pending' | 'accepted' | 'ready' | 'completed' | 'rejected' | 'canceled';

const STYLES: Record<Status, { ring: string; text: string; label: string; rotate: string }> = {
  pending: { ring: 'border-amber-600', text: 'text-amber-700', label: 'Pending', rotate: '-rotate-3' },
  accepted: { ring: 'border-blue-600', text: 'text-blue-700', label: 'Accepted', rotate: 'rotate-2' },
  ready: { ring: 'border-blue-600', text: 'text-blue-700', label: 'Ready', rotate: '-rotate-2' },
  completed: { ring: 'border-green-700', text: 'text-green-800', label: 'Delivered', rotate: 'rotate-2' },
  rejected: { ring: 'border-red-700', text: 'text-red-800', label: 'Rejected', rotate: '-rotate-3' },
  canceled: { ring: 'border-red-700', text: 'text-red-800', label: 'Canceled', rotate: 'rotate-3' },
};

interface Props {
  status: string;
  size?: 'sm' | 'lg';
}

// A rubber-stamp-styled status badge — dashed double ring for the large
// order-detail variant, a compact tilted pill for list rows.
const StatusStamp: React.FC<Props> = ({ status, size = 'sm' }) => {
  const style = STYLES[status as Status] ?? STYLES.pending;
  const fontFamily = "'Space Grotesk', sans-serif";

  if (size === 'lg') {
    return (
      <div
        className={`relative w-24 h-24 sm:w-28 sm:h-28 rounded-full border-[3px] border-dashed flex items-center justify-center shrink-0 ${style.ring} ${style.rotate}`}
      >
        <div className={`absolute inset-1.5 rounded-full border ${style.ring} opacity-50`} />
        <span className={`font-bold uppercase tracking-wide text-xs sm:text-sm text-center leading-tight px-2 ${style.text}`} style={{ fontFamily }}>
          {style.label}
        </span>
      </div>
    );
  }

  return (
    <span
      className={`inline-flex items-center rounded-full border border-dashed px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${style.ring} ${style.text} ${style.rotate}`}
      style={{ fontFamily }}
    >
      {style.label}
    </span>
  );
};

export default StatusStamp;
