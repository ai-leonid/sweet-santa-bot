import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { canUseHapticFeedback, playSuccessHaptic } from '../src/lib/holiday/haptic';

describe('haptic helpers', () => {
  it('пропускает вибрацию без SDK 6.1', () => {
    assert.equal(canUseHapticFeedback(undefined), false);
    assert.equal(canUseHapticFeedback({ isVersionAtLeast: () => false, HapticFeedback: { notificationOccurred: () => {} } }), false);
    assert.equal(canUseHapticFeedback({ isVersionAtLeast: (version) => version === '6.1', HapticFeedback: { notificationOccurred: () => {} } }), true);
  });

  it('не падает, если клиент бросает ошибку', () => {
    const played = playSuccessHaptic({
      isVersionAtLeast: () => true,
      HapticFeedback: {
        notificationOccurred: () => {
          throw new Error('unsupported');
        },
      },
    });
    assert.equal(played, false);
  });
});
