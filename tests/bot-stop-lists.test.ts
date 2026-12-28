import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { availableStopTargets, canOpenStopLists } from '../src/lib/bot/stop-lists';

describe('canOpenStopLists', () => {
  it('allows only the creator in draft', () => {
    assert.equal(canOpenStopLists({ isCreator: true, status: 'DRAFT' }), true);
    assert.equal(canOpenStopLists({ isCreator: false, status: 'DRAFT' }), false);
    assert.equal(canOpenStopLists({ isCreator: true, status: 'COMPLETED' }), false);
  });
});

describe('availableStopTargets', () => {
  it('hides self and already excluded people', () => {
    const targets = availableStopTargets({
      whoId: 'a',
      participants: [{ id: 'a' }, { id: 'b' }, { id: 'c' }],
      excludedWhomIds: ['b'],
    });
    assert.deepEqual(targets.map((item) => item.id), ['c']);
  });
});
