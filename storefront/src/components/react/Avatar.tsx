import React from 'react';
import { colorForEmail, initialFor } from '@/lib/avatarColor';

const SIZES = {
  sm: 'w-8 h-8 text-sm',
  md: 'w-10 h-10 text-base',
  lg: 'w-14 h-14 text-xl',
};

interface Props {
  name?: string | null;
  email: string;
  size?: keyof typeof SIZES;
  className?: string;
}

// A colored-initial avatar — color is a deterministic hash of the email, so
// the same customer always gets the same color across the storefront.
const Avatar: React.FC<Props> = ({ name, email, size = 'md', className = '' }) => (
  <div
    className={`flex shrink-0 items-center justify-center rounded-full font-semibold text-white ${SIZES[size]} ${className}`}
    style={{ backgroundColor: colorForEmail(email) }}
  >
    {initialFor(name, email)}
  </div>
);

export default Avatar;
