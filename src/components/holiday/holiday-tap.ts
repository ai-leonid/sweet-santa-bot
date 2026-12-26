'use client';

import { useState, type PointerEvent } from 'react';

const TAP_MS = 280;

export function useHolidayTap() {
  const [pressed, setPressed] = useState(false);

  const press = () => {
    setPressed(true);
    window.setTimeout(() => setPressed(false), TAP_MS);
  };

  return {
    pressed,
    tapProps: {
      'data-holiday-tap': pressed ? 'on' : undefined,
      onPointerDown: (_event: PointerEvent<HTMLElement>) => press(),
    },
  };
}
