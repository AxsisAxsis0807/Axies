import { useId } from 'react';
import type { GameDefinition } from '@/games/registry';
import { cn } from '@/utils/cn';

/**
 * Original, code-generated preview artwork. No third-party images are used.
 * Each category has a distinct pattern so cards stay recognisable without reading text.
 */
export function GameArt({
  game,
  className,
  glyphClassName,
}: {
  game: GameDefinition;
  className?: string;
  glyphClassName?: string;
}) {
  const patternId = useId();
  const accent = game.accent;
  const pattern = game.preview.pattern;

  return (
    <div
      className={cn('relative flex items-center justify-center overflow-hidden', className)}
      style={{
        background: `radial-gradient(ellipse at 50% 120%, ${accent}26, transparent 70%)`,
        backgroundColor: 'var(--c-surface)',
      }}
      aria-hidden="true"
    >
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 320 150" preserveAspectRatio="none">
        <defs>
          <pattern id={patternId} width="24" height="24" patternUnits="userSpaceOnUse">
            {pattern === 'grid' ? (
              <path d="M24 0H0V24" fill="none" stroke={accent} strokeOpacity="0.16" strokeWidth="1" />
            ) : (
              <path d="M0 24L24 0" stroke={accent} strokeOpacity="0.1" strokeWidth="1" />
            )}
          </pattern>
        </defs>
        <rect width="320" height="150" fill={`url(#${patternId})`} />
        {pattern === 'rings' ? (
          <g fill="none" stroke={accent} strokeOpacity="0.22">
            <circle cx="160" cy="78" r="26" />
            <circle cx="160" cy="78" r="46" strokeOpacity="0.14" />
            <circle cx="160" cy="78" r="68" strokeOpacity="0.08" />
          </g>
        ) : null}
        {pattern === 'cross' ? (
          <g stroke={accent} strokeOpacity="0.2">
            <path d="M160 20v116M104 78h112" />
            <circle cx="160" cy="78" r="30" fill="none" />
          </g>
        ) : null}
        {pattern === 'wave' ? (
          <g fill="none" stroke={accent} strokeOpacity="0.24">
            {[0, 1, 2].map((line) => (
              <path
                key={line}
                d={`M0 ${56 + line * 24} C 50 ${28 + line * 24}, 90 ${84 + line * 24}, 150 ${56 + line * 24} S 250 ${28 + line * 24}, 320 ${56 + line * 24}`}
                strokeWidth={line === 0 ? 2 : 1}
              />
            ))}
          </g>
        ) : null}
        {pattern === 'arc' ? (
          <g fill="none" stroke={accent} strokeOpacity="0.22">
            <path d="M40 130C40 70 90 30 160 30s120 40 120 100" strokeWidth="1.5" />
            <path d="M72 130c0-44 36-78 88-78s88 34 88 78" strokeOpacity="0.14" />
          </g>
        ) : null}
        {pattern === 'blocks' ? (
          <g fill={accent} fillOpacity="0.14">
            <rect x="34" y="96" width="42" height="42" rx="8" />
            <rect x="86" y="96" width="18" height="18" rx="4" />
            <rect x="216" y="34" width="30" height="30" rx="6" />
            <rect x="254" y="74" width="48" height="48" rx="10" fillOpacity="0.09" />
          </g>
        ) : null}
        <path d="M0 150L320 150" stroke={accent} strokeOpacity="0.32" />
      </svg>

      <span
        className={cn(
          'relative z-10 select-none text-[58px] leading-none drop-shadow-sm',
          glyphClassName,
        )}
        style={{ color: accent }}
      >
        {game.preview.glyph}
      </span>
    </div>
  );
}
