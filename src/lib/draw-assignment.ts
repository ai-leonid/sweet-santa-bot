export type DrawParticipant = { id: string };
export type DrawExclusion = { whoId: string; whomId: string };
export type DrawAssignment = { giverId: string; receiverId: string };

function shuffleInPlace<T>(items: T[], random: () => number): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const current = items[i];
    const swap = items[j];
    if (current === undefined || swap === undefined) continue;
    items[i] = swap;
    items[j] = current;
  }
  return items;
}

function buildExclusionMap(exclusions: DrawExclusion[]): Map<string, Set<string>> {
  const map = new Map<string, Set<string>>();
  for (const exclusion of exclusions) {
    const current = map.get(exclusion.whoId) ?? new Set<string>();
    current.add(exclusion.whomId);
    map.set(exclusion.whoId, current);
  }
  return map;
}

export function isValidDrawAssignment(
  participants: DrawParticipant[],
  exclusions: DrawExclusion[],
  assignment: DrawAssignment[],
): boolean {
  if (assignment.length !== participants.length) return false;

  const ids = new Set(participants.map((p) => p.id));
  const givers = new Set<string>();
  const receivers = new Set<string>();
  const banned = buildExclusionMap(exclusions);

  for (const row of assignment) {
    if (!ids.has(row.giverId) || !ids.has(row.receiverId)) return false;
    if (row.giverId === row.receiverId) return false;
    if (banned.get(row.giverId)?.has(row.receiverId)) return false;
    if (givers.has(row.giverId) || receivers.has(row.receiverId)) return false;
    givers.add(row.giverId);
    receivers.add(row.receiverId);
  }

  return givers.size === participants.length && receivers.size === participants.length;
}

export function findDrawAssignment(
  participants: DrawParticipant[],
  exclusions: DrawExclusion[],
  random: () => number = Math.random,
): DrawAssignment[] | null {
  if (participants.length < 3) return null;

  const ids = participants.map((p) => p.id);
  const banned = buildExclusionMap(exclusions);
  const used = new Set<string>();
  const assignment: DrawAssignment[] = [];

  const search = (index: number): boolean => {
    if (index === ids.length) return true;
    const giverId = ids[index];
    if (!giverId) return false;

    const candidates = shuffleInPlace(
      ids.filter((receiverId) => {
        if (receiverId === giverId) return false;
        if (used.has(receiverId)) return false;
        if (banned.get(giverId)?.has(receiverId)) return false;
        return true;
      }),
      random,
    );

    for (const receiverId of candidates) {
      used.add(receiverId);
      assignment.push({ giverId, receiverId });
      if (search(index + 1)) return true;
      assignment.pop();
      used.delete(receiverId);
    }

    return false;
  };

  if (!search(0)) return null;
  if (!isValidDrawAssignment(participants, exclusions, assignment)) return null;
  return assignment;
}
