/** A rectangle on screen, in pixels from the top left of the window. */
export type Box = { x: number; y: number; width: number; height: number };
export type Size = { width: number; height: number };

const GAP = 6;
const EDGE = 4;
const CORNER = 8;

const right = ({ x, width }: Box) => x + width;
const bottom = ({ y, height }: Box) => y + height;

export function grow({ x, y, width, height }: Box, by: number): Box {
  return { x: x - by, y: y - by, width: width + 2 * by, height: height + 2 * by };
}

function overlap(a: Box, b: Box): number {
  const across = Math.min(right(a), right(b)) - Math.max(a.x, b.x);
  const down = Math.min(bottom(a), bottom(b)) - Math.max(a.y, b.y);
  return across > 0 && down > 0 ? across * down : 0;
}

function around(a: Box, b: Box): Box {
  const [x, y] = [Math.min(a.x, b.x), Math.min(a.y, b.y)];
  return {
    x,
    y,
    width: Math.max(right(a), right(b)) - x,
    height: Math.max(bottom(a), bottom(b)) - y,
  };
}

/** Joins boxes that overlap, as a hole cut twice would be dark again. */
export function joinOverlaps(boxes: readonly Box[]): Box[] {
  return boxes.reduce<Box[]>((apart, box) => {
    const touching = apart.filter((each) => overlap(each, box) > 0);
    if (touching.length === 0) return [...apart, box];
    const rest = apart.filter((each) => !touching.includes(each));
    // The joined box may reach others that neither part of it did.
    return joinOverlaps([...rest, touching.reduce(around, box)]);
  }, []);
}

/**
 * The dark as a CSS path: the whole window with a rounded hole for each box. There are always
 * `count` holes, because a browser can only glide between paths with the same parts.
 */
export function darkPath(window: Size, boxes: readonly Box[], count: number): string {
  const middle = { x: window.width / 2, y: window.height / 2, width: 0, height: 0 };
  const holes = Array.from({ length: count }, (_, index) => boxes[index] ?? boxes[0] ?? middle);
  const drawn = holes.map((box, index) =>
    // A spare hole waits, closed, on the edge of the first. Safari blocks a press right on one, and
    // a button lies inside the edge.
    holePath(index < boxes.length ? box : topOf(box)),
  );
  const { width, height } = window;
  return `path(evenodd, "M0 0H${String(width)}V${String(height)}H0Z${drawn.join('')}")`;
}

function topOf({ x, y, width }: Box): Box {
  return { x: x + width / 2, y, width: 0, height: 0 };
}

function holePath(box: Box): string {
  const corner = Math.min(CORNER, box.width / 2, box.height / 2);
  const arc = (x: number, y: number) =>
    `A${[corner, corner, 0, 0, 1, x, y].map((each) => String(each)).join(' ')}`;
  const line = (x: number, y: number) => `L${String(x)} ${String(y)}`;
  const { x, y } = box;
  const [far, low] = [right(box), bottom(box)];
  return [
    `M${String(x + corner)} ${String(y)}`,
    line(far - corner, y),
    arc(far, y + corner),
    line(far, low - corner),
    arc(far - corner, low),
    line(x + corner, low),
    arc(x, low - corner),
    line(x, y + corner),
    arc(x + corner, y),
    'Z',
  ].join('');
}

/**
 * Where the card goes: clear of everything lit if it can be, and otherwise over the things to
 * notice rather than `target`, which is what the player has to press. Then as near as it can be.
 */
export function placeCard(
  card: Size,
  window: Size,
  target: Box | null,
  notices: readonly Box[],
): { x: number; y: number } {
  const lit = target === null ? notices : [target, ...notices];
  const near = target ?? notices[0] ?? { x: window.width / 2, y: 0, width: 0, height: 0 };
  const within = (at: number, size: number, limit: number) =>
    Math.max(EDGE, Math.min(at, limit - size - EDGE));
  const places = (start: (box: Box) => number, length: 'width' | 'height') => {
    const [size, limit] = [card[length], window[length]];
    return [
      EDGE,
      limit,
      start(near) + near[length] / 2 - size / 2,
      ...lit.flatMap((box) => [start(box) - GAP - size, start(box) + box[length] + GAP]),
    ].map((at) => within(at, size, limit));
  };
  const cost = (at: Box) => {
    const covered = notices.reduce((sum, box) => sum + overlap(at, box), 0);
    const blocked = target === null ? 0 : overlap(at, target);
    const away = Math.hypot(
      at.x + at.width / 2 - (near.x + near.width / 2),
      at.y + at.height / 2 - (near.y + near.height / 2),
    );
    return blocked * 1e6 + covered * 1e3 + away;
  };
  const rows = places(({ y }) => y, 'height');
  const [first, ...others] = places(({ x }) => x, 'width').flatMap((x) =>
    rows.map((y) => ({ x, y, ...card })),
  );
  const best = others.reduce(
    (least, at) => (cost(at) < cost(least) ? at : least),
    first ?? { x: EDGE, y: EDGE, ...card },
  );
  return { x: best.x, y: best.y };
}
