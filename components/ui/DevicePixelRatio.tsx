'use client';
// Copies window.devicePixelRatio (physical pixels per CSS px) into a CSS custom property on
// <html>, so sprites can snap to whole physical pixels (the `pixel-snap` rule in app/globals.css).
// It updates when the ratio changes: browser zoom, or the window moving to a screen with
// different display scaling. Renders nothing.
import { useEffect } from 'react';
import { DEVICE_PIXEL_RATIO_VARIABLE } from '@config/sprites';

export function DevicePixelRatio() {
  useEffect(() => {
    const root = document.documentElement;
    let query: MediaQueryList | undefined;

    const update = () => {
      const ratio = window.devicePixelRatio;
      root.style.setProperty(DEVICE_PIXEL_RATIO_VARIABLE, String(ratio));
      // A resolution query only fires when the ratio leaves its value, so watch the new one.
      query?.removeEventListener('change', update);
      query = window.matchMedia(`(resolution: ${ratio}dppx)`);
      query.addEventListener('change', update);
    };

    update();
    return () => {
      query?.removeEventListener('change', update);
      root.style.removeProperty(DEVICE_PIXEL_RATIO_VARIABLE);
    };
  }, []);

  return null;
}
