import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('test runner', () => {
  it('runs typescript tests', () => {
    assert.equal(1 + 1, 2);
  });
});
