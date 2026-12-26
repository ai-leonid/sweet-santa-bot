type HapticHost = {
  isVersionAtLeast?: (version: string) => boolean;
  HapticFeedback?: {
    notificationOccurred?: (type: 'success') => unknown;
  };
};

export function canUseHapticFeedback(webApp: HapticHost | undefined): boolean {
  if (!webApp?.HapticFeedback?.notificationOccurred) return false;
  if (typeof webApp.isVersionAtLeast === 'function') {
    return webApp.isVersionAtLeast('6.1');
  }
  return true;
}

export function playSuccessHaptic(webApp: HapticHost | undefined, enabled = true): boolean {
  if (!enabled) return false;
  if (!canUseHapticFeedback(webApp)) return false;
  try {
    webApp?.HapticFeedback?.notificationOccurred?.('success');
    return true;
  } catch {
    return false;
  }
}
