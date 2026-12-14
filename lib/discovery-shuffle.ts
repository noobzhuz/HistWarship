type DiscoveryCandidate = {
  id: string;
};

type RandomSource = () => number;

const getRandomIndex = (length: number, random: RandomSource) => {
  const value = random();
  const boundedValue = Number.isFinite(value)
    ? Math.min(Math.max(value, 0), 1 - Number.EPSILON)
    : 0;

  return Math.floor(boundedValue * length);
};

export function selectRandomDiscoveryShips<T extends DiscoveryCandidate>(
  ships: readonly T[],
  count: number,
  excludedIds: ReadonlySet<string> = new Set<string>(),
  random: RandomSource = Math.random,
) {
  const selectionSize = Math.min(Math.max(Math.trunc(count), 0), ships.length);
  const eligibleShips = ships.filter((ship) => !excludedIds.has(ship.id));
  const pool = [...(eligibleShips.length >= selectionSize ? eligibleShips : ships)];

  for (let index = 0; index < selectionSize; index += 1) {
    const remainingCount = pool.length - index;
    const selectedIndex = index + getRandomIndex(remainingCount, random);
    [pool[index], pool[selectedIndex]] = [pool[selectedIndex], pool[index]];
  }

  return pool.slice(0, selectionSize);
}
