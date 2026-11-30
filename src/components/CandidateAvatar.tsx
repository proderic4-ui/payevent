import { useState } from 'react';

interface CandidateAvatarProps {
  name: string;
  number: string;
  photo?: string;
  accentColor?: string;
  size?: 'sm' | 'md' | 'lg';
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
}

export function CandidateAvatar({
  name,
  number,
  photo,
  accentColor = '#EA580C',
  size = 'md',
}: CandidateAvatarProps) {
  const [imgError, setImgError] = useState(false);

  const sizeClasses =
    size === 'sm'
      ? 'h-12 w-12 text-sm'
      : size === 'lg'
        ? 'h-24 w-24 text-2xl'
        : 'h-full w-full text-2xl';

  if (photo && !imgError) {
    return (
      <img
        src={photo}
        alt={`Candidate ${number} — ${name}`}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`${sizeClasses} object-cover object-top`}
      />
    );
  }

  const initials = getInitials(name);

  return (
    <div
      className={`${sizeClasses} relative flex flex-col items-center justify-center overflow-hidden select-none`}
      style={{
        background: `linear-gradient(135deg, ${accentColor} 0%, #111115 100%)`,
      }}
      aria-label={`Portrait de ${name}`}
    >
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-15"
        viewBox="0 0 120 120"
        fill="none"
      >
        <pattern
          id={`kente-${number}`}
          width="24"
          height="24"
          patternUnits="userSpaceOnUse"
        >
          <path d="M0 12H24M12 0V24" stroke="#FFFFFF" strokeWidth="1.5" />
          <rect x="4" y="4" width="4" height="4" fill="#F97316" />
          <rect x="16" y="16" width="4" height="4" fill="#F97316" />
        </pattern>
        <rect width="120" height="120" fill={`url(#kente-${number})`} />
      </svg>

      <span className="relative font-display font-bold tracking-tight text-white">
        {initials}
      </span>
      {size !== 'sm' && (
        <span className="relative mt-1 font-mono text-xs font-medium text-orange-200 tabular-nums">
          N° {number}
        </span>
      )}
    </div>
  );
}
