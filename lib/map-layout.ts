export type ProjectedMapItem<T> = {
  item: T;
  x: number;
  y: number;
  personal?: boolean;
};

export type ProjectedMapGroup<T> = {
  items: T[];
  x: number;
  y: number;
};

export function clusterProjectedItems<T extends { slug: string }>(
  items: Array<ProjectedMapItem<T>>,
  threshold: number,
  prioritySlug?: string,
) {
  const groups: Array<ProjectedMapGroup<T> & { sumX: number; sumY: number }> = [];

  // Personal sites are neither cluster candidates nor possible cluster centers.
  const personal: ProjectedMapGroup<T>[] = [];
  const ordinary: ProjectedMapItem<T>[] = [];
  for (const point of items) {
    if (point.personal) personal.push({ items: [point.item], x: point.x, y: point.y });
    else ordinary.push(point);
  }
  for (const projected of ordinary.sort((left, right) => left.item.slug.localeCompare(right.item.slug))) {
    if (projected.item.slug === prioritySlug || threshold <= 0) {
      groups.push({ items: [projected.item], x: projected.x, y: projected.y, sumX: projected.x, sumY: projected.y });
      continue;
    }

    const nearby = groups.find((group) =>
      !group.items.some((item) => item.slug === prioritySlug)
      && Math.hypot(group.x - projected.x, group.y - projected.y) <= threshold,
    );

    if (!nearby) {
      groups.push({ items: [projected.item], x: projected.x, y: projected.y, sumX: projected.x, sumY: projected.y });
      continue;
    }

    nearby.items.push(projected.item);
    nearby.sumX += projected.x;
    nearby.sumY += projected.y;
    nearby.x = nearby.sumX / nearby.items.length;
    nearby.y = nearby.sumY / nearby.items.length;
  }

  return groups.map(({ items: groupItems, x, y }) => ({ items: groupItems, x, y })).concat(personal);
}

type LabelCandidate = {
  slug: string;
  name: string;
  x: number;
  y: number;
  personal?: { anchorX: number; labelOffset: number };
};

type LabelBox = { left: number; right: number; top: number; bottom: number };

const boxesOverlap = (left: LabelBox, right: LabelBox) =>
  left.left < right.right && left.right > right.left && left.top < right.bottom && left.bottom > right.top;

export function selectCollisionFreeLabels(
  candidates: LabelCandidate[],
  viewport: { width: number; height: number },
  prioritySlug?: string,
) {
  const accepted: LabelBox[] = [];
  const icons = candidates.flatMap(({ x, y, personal }) => personal ? [{
    left: x - personal.anchorX, right: x + personal.labelOffset, top: y - 40, bottom: y + 4,
  }] : []);
  const visible = new Set<string>();
  const ordered = [...candidates].sort((left, right) => {
    if (left.slug === prioritySlug) return -1;
    if (right.slug === prioritySlug) return 1;
    if (!!left.personal !== !!right.personal) return left.personal ? -1 : 1;
    return left.x - right.x || left.y - right.y || left.name.localeCompare(right.name);
  });

  for (const candidate of ordered) {
    const width = Math.min(190, Math.max(56, candidate.name.length * 8 + 22));
    const left = candidate.x + (candidate.personal?.labelOffset ?? 16) + 6;
    const box = {
      left,
      right: left + width,
      top: candidate.y - 35,
      bottom: candidate.y - 9,
    };
    const insideViewport = box.left >= 0 && box.right <= viewport.width
      && box.top >= 0 && box.bottom <= viewport.height;

    if (!insideViewport) continue;
    if (icons.some(icon => boxesOverlap(box, icon))) continue;
    if (candidate.slug !== prioritySlug && accepted.some((other) => boxesOverlap(box, other))) continue;

    accepted.push(box);
    visible.add(candidate.slug);
  }

  return visible;
}
