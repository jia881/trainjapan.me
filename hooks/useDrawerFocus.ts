'use client';

import { useEffect, useRef } from 'react';

function restoreFocusIfSafe(
  previousActive: HTMLElement | null,
  drawerEl: HTMLElement | null
) {
  if (!previousActive || !previousActive.isConnected) return;
  const activeEl = document.activeElement;
  if (
    activeEl === document.body ||
    activeEl === null ||
    (drawerEl !== null && drawerEl.contains(activeEl))
  ) {
    previousActive.focus({ preventScroll: true });
  }
}

export function useDrawerFocus<T extends HTMLElement = HTMLElement>(
  isOpen: boolean,
  contentKey?: string | null
) {
  const drawerRef = useRef<T | null>(null);
  const previousActiveRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (isOpen) {
      if (!wasOpenRef.current) {
        previousActiveRef.current =
          document.activeElement instanceof HTMLElement ? document.activeElement : null;
        wasOpenRef.current = true;
      }

      const rafId = window.requestAnimationFrame(() => {
        drawerRef.current?.focus({ preventScroll: true });
      });

      return () => {
        window.cancelAnimationFrame(rafId);
      };
    }

    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      const prev = previousActiveRef.current;
      previousActiveRef.current = null;
      restoreFocusIfSafe(prev, drawerRef.current);
    }
  }, [isOpen, contentKey]);

  useEffect(() => {
    const refObj = drawerRef;
    return () => {
      if (!wasOpenRef.current) return;
      wasOpenRef.current = false;
      const prev = previousActiveRef.current;
      previousActiveRef.current = null;
      restoreFocusIfSafe(prev, refObj.current);
    };
  }, []);

  return drawerRef;
}
