import React from 'react';

// A row of small circles matching the page background, sat half-over a
// card's edge to read as a torn/perforated seam — used on the passbook
// card and the order-history ledger card. Purely decorative.
interface Props {
  className?: string;
  holeCount?: number;
}

const Perforation: React.FC<Props> = ({ className = '', holeCount = 16 }) => (
  <div className={`flex items-center justify-between px-3 pointer-events-none select-none ${className}`} aria-hidden="true">
    {Array.from({ length: holeCount }).map((_, i) => (
      <span key={i} className="block w-[7px] h-[7px] rounded-full bg-background shrink-0" />
    ))}
  </div>
);

export default Perforation;
