import { pick, randomInt, shuffle } from './gameUtils';
import { SHAPE_COLORS, type ShapeKind } from './ShapeGlyph';

const KINDS: ShapeKind[] = ['circle', 'square', 'triangle', 'diamond', 'hex', 'star'];
const ROTATIONS = [0, 45, 90, 135];

export interface ShapeSpec { kind: ShapeKind; color: string; rotation: number }
export interface MatchOption { id: string; shapes: ShapeSpec[]; correct: boolean }
export interface MatchPuzzle { target: ShapeSpec[]; options: MatchOption[] }

function visibleRotations(kind: ShapeKind): number[] {
  // Circle rotations are invisible; square and diamond are invariant under 90 degrees.
  return kind === 'circle' ? [0] : kind === 'square' || kind === 'diamond' ? [0, 45] : ROTATIONS;
}

function makeShape(): ShapeSpec {
  const kind = pick(KINDS);
  return { kind, color: pick(SHAPE_COLORS), rotation: pick(visibleRotations(kind)) };
}

export function shapeSignature(shapes: ShapeSpec[]): string {
  return JSON.stringify(shapes.map(({ kind, color, rotation }) => [
    kind, color, kind === 'circle' ? 0 : kind === 'square' || kind === 'diamond' ? rotation % 90 : rotation,
  ]));
}

export function makeMatchPuzzle(): MatchPuzzle {
  const target = Array.from({ length: randomInt(2, 3) }, makeShape);
  const candidates = new Map<string, ShapeSpec[]>();
  const original = shapeSignature(target);
  for (const [index, spec] of target.entries()) {
    const alternatives: ShapeSpec[] = [
      ...KINDS.filter(kind => kind !== spec.kind && !(['square', 'diamond'].includes(kind) && ['square', 'diamond'].includes(spec.kind))).map(kind => ({ ...spec, kind, rotation: visibleRotations(kind)[0]! })),
      ...SHAPE_COLORS.filter(color => color !== spec.color).map(color => ({ ...spec, color })),
      ...visibleRotations(spec.kind).filter(rotation => rotation !== spec.rotation).map(rotation => ({ ...spec, rotation })),
    ];
    for (const alternate of alternatives) {
      const shapes = target.map((shape, i) => i === index ? alternate : { ...shape });
      const key = shapeSignature(shapes);
      if (key !== original) candidates.set(key, shapes);
    }
  }
  const options: MatchOption[] = [{ id: 'correct', shapes: target.map(shape => ({ ...shape })), correct: true }];
  shuffle([...candidates.values()]).slice(0, 3).forEach((shapes, index) => {
    options.push({ id: 'option-' + (index + 1), shapes, correct: false });
  });
  return { target, options: shuffle(options) };
}

export interface Route { id: string; segments: number[]; total: number }
export function makeRoutePuzzle(): { routes: Route[]; answerId: string } {
  const ids = ['a', 'b', 'c'];
  const makeRoute = (id: string, segments: number[]): Route => ({
    id, segments, total: segments.reduce((sum, value) => sum + value, 0),
  });
  for (let attempt = 0; attempt < 60; attempt++) {
    const routes = ids.map(id => makeRoute(id, Array.from({ length: 3 }, () => randomInt(4, 28) * 10)));
    if (new Set(routes.map(route => route.total)).size === 3) {
      return { routes, answerId: [...routes].sort((a, b) => a.total - b.total)[0]!.id };
    }
  }
  // Bounded fallback preserves segment ranges and guarantees a unique minimum.
  const routes = shuffle([[40, 50, 60], [60, 70, 80], [80, 90, 100]])
    .map((segments, index) => makeRoute(ids[index]!, segments));
  return { routes, answerId: [...routes].sort((a, b) => a.total - b.total)[0]!.id };
}

export function makeSearchPuzzle(cellCount: number): { cells: ShapeKind[]; oddIndex: number } {
  const majority = pick(KINDS);
  const odd = pick(KINDS.filter(kind => kind !== majority));
  const oddIndex = randomInt(0, cellCount - 1);
  return { cells: Array.from({ length: cellCount }, (_, index) => index === oddIndex ? odd : majority), oddIndex };
}
