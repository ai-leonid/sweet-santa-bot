import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  findDrawAssignment,
  isValidDrawAssignment,
} from '../src/lib/draw-assignment';

const people = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }];

describe('findDrawAssignment', () => {
  it('allows two mutual pairs when stop-lists force them', () => {
    const exclusions = [
      { whoId: 'a', whomId: 'c' },
      { whoId: 'a', whomId: 'd' },
      { whoId: 'b', whomId: 'c' },
      { whoId: 'b', whomId: 'd' },
      { whoId: 'c', whomId: 'a' },
      { whoId: 'c', whomId: 'b' },
      { whoId: 'd', whomId: 'a' },
      { whoId: 'd', whomId: 'b' },
    ];

    const assignment = findDrawAssignment(people, exclusions, () => 0);
    assert.ok(assignment);
    assert.equal(isValidDrawAssignment(people, exclusions, assignment), true);

    const map = new Map(assignment.map((row) => [row.giverId, row.receiverId]));
    assert.equal(map.get('a'), 'b');
    assert.equal(map.get('b'), 'a');
    assert.equal(map.get('c'), 'd');
    assert.equal(map.get('d'), 'c');
  });

  it('never assigns a self gift', () => {
    const assignment = findDrawAssignment(
      [{ id: 'a' }, { id: 'b' }, { id: 'c' }],
      [],
      () => 0,
    );
    assert.ok(assignment);
    for (const row of assignment) {
      assert.notEqual(row.giverId, row.receiverId);
    }
  });

  it('never breaks a stop-list', () => {
    const exclusions = [{ whoId: 'a', whomId: 'b' }];
    const assignment = findDrawAssignment(
      [{ id: 'a' }, { id: 'b' }, { id: 'c' }],
      exclusions,
      () => 0,
    );
    assert.ok(assignment);
    assert.equal(
      assignment.some((row) => row.giverId === 'a' && row.receiverId === 'b'),
      false,
    );
  });

  it('returns null when stop-lists make a valid draw impossible', () => {
    const exclusions = [
      { whoId: 'a', whomId: 'b' },
      { whoId: 'a', whomId: 'c' },
    ];
    const assignment = findDrawAssignment(
      [{ id: 'a' }, { id: 'b' }, { id: 'c' }],
      exclusions,
      () => 0,
    );
    assert.equal(assignment, null);
  });
});
