export function canOpenStopLists(input: { isCreator: boolean; status: string }): boolean {
  return input.isCreator && input.status === 'DRAFT';
}

export function availableStopTargets<T extends { id: string }>(input: {
  whoId: string;
  participants: T[];
  excludedWhomIds: string[];
}): T[] {
  const excluded = new Set(input.excludedWhomIds);
  return input.participants.filter(
    (participant) => participant.id !== input.whoId && !excluded.has(participant.id),
  );
}
