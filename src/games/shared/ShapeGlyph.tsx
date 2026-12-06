export type ShapeKind = 'circle' | 'square' | 'triangle' | 'diamond' | 'hex' | 'star';

export const SHAPE_COLORS = ['#9B8CFF', '#6CC8F5', '#42D6A4', '#F1C568', '#F16C7D', '#D6A0FF'];

const POINTS: Record<Exclude<ShapeKind, 'circle'>, string> = {
  square: '5,5 19,5 19,19 5,19',
  triangle: '12,4 21,20 3,20',
  diamond: '12,2.5 21.5,12 12,21.5 2.5,12',
  hex: '7,3.5 17,3.5 22,12 17,20.5 7,20.5 2,12',
  star: '12,2 14.9,8.6 22,9.4 16.7,14.2 18.2,21.2 12,17.6 5.8,21.2 7.3,14.2 2,9.4 9.1,8.6',
};

export function ShapeGlyph({
  kind,
  color,
  rotation = 0,
  size = 26,
  className,
}: {
  kind: ShapeKind;
  color: string;
  rotation?: number;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      className={className}
      style={{ transform: `rotate(${rotation}deg)` }}
    >
      {kind === 'circle' ? (
        <circle cx="12" cy="12" r="8.5" fill={color} />
      ) : (
        <polygon points={POINTS[kind]} fill={color} />
      )}
    </svg>
  );
}
