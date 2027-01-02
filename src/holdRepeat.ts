export type HoldRepeatRect = {
  left: number;
  right: number;
  top: number;
  bottom: number;
};

export type HoldRepeatEventTarget = {
  addEventListener: (type: string, listener: EventListenerOrEventListenerObject) => void;
  removeEventListener: (type: string, listener: EventListenerOrEventListenerObject) => void;
};

export type HoldRepeatButton = HoldRepeatEventTarget & {
  disabled: boolean;
  getBoundingClientRect: () => HoldRepeatRect;
};

export type HoldRepeatDocument = HoldRepeatEventTarget & {
  hidden?: boolean;
};

export type HoldRepeatOptions = {
  onStep: () => boolean;
  onEnd?: (didRepeat: boolean) => void;
  initialDelayMs?: number;
  repeatIntervalMs?: number;
  windowTarget?: HoldRepeatEventTarget;
  documentTarget?: HoldRepeatDocument;
};

export type HoldRepeatController = {
  cancel: () => void;
  destroy: () => void;
};

type PointerEventLike = {
  pointerId: number;
  isPrimary: boolean;
  pointerType: string;
  button: number;
  clientX: number;
  clientY: number;
};

const DEFAULT_INITIAL_DELAY_MS = 400;
const DEFAULT_REPEAT_INTERVAL_MS = 120;
const CLICK_SUPPRESS_CLEAR_MS = 50;

export function bindHoldRepeat(
  button: HoldRepeatButton,
  options: HoldRepeatOptions,
): HoldRepeatController {
  const {
    onStep,
    onEnd,
    initialDelayMs = DEFAULT_INITIAL_DELAY_MS,
    repeatIntervalMs = DEFAULT_REPEAT_INTERVAL_MS,
    windowTarget = typeof window !== 'undefined' ? window : undefined,
    documentTarget = typeof document !== 'undefined' ? document : undefined,
  } = options;

  let activePointerId: number | null = null;
  let suppressedPointerId: number | null = null;
  let didRepeat = false;
  let suppressNextClick = false;
  let initialDelayTimer: ReturnType<typeof setTimeout> | null = null;
  let repeatTimer: ReturnType<typeof setInterval> | null = null;
  let suppressResetTimer: ReturnType<typeof setTimeout> | null = null;
  let globalListenersAttached = false;

  const clearHoldTimers = (): void => {
    if (initialDelayTimer !== null) {
      clearTimeout(initialDelayTimer);
      initialDelayTimer = null;
    }
    if (repeatTimer !== null) {
      clearInterval(repeatTimer);
      repeatTimer = null;
    }
  };

  const clearSuppressResetTimer = (): void => {
    if (suppressResetTimer !== null) {
      clearTimeout(suppressResetTimer);
      suppressResetTimer = null;
    }
  };

  const scheduleSuppressClear = (delayMs: number): void => {
    clearSuppressResetTimer();
    suppressResetTimer = setTimeout(() => {
      suppressResetTimer = null;
      suppressNextClick = false;
    }, delayMs);
  };

  const isTrackedPointer = (pointerId: number): boolean =>
    (activePointerId !== null && pointerId === activePointerId) ||
    (suppressedPointerId !== null && pointerId === suppressedPointerId);

  const handleGlobalPointerEnd: EventListener = (event) => {
    const pointerEvent = event as unknown as PointerEventLike;
    if (isTrackedPointer(pointerEvent.pointerId)) {
      releasePointerGesture();
    }
  };

  const handleWindowBlur: EventListener = () => {
    releasePointerGesture();
  };

  const handleVisibilityChange: EventListener = () => {
    if (documentTarget?.hidden) {
      releasePointerGesture();
    }
  };

  const attachGlobalListeners = (): void => {
    if (globalListenersAttached) return;
    globalListenersAttached = true;
    windowTarget?.addEventListener('pointerup', handleGlobalPointerEnd);
    windowTarget?.addEventListener('pointercancel', handleGlobalPointerEnd);
    windowTarget?.addEventListener('blur', handleWindowBlur);
    documentTarget?.addEventListener('visibilitychange', handleVisibilityChange);
  };

  const detachGlobalListeners = (): void => {
    if (!globalListenersAttached) return;
    globalListenersAttached = false;
    windowTarget?.removeEventListener('pointerup', handleGlobalPointerEnd);
    windowTarget?.removeEventListener('pointercancel', handleGlobalPointerEnd);
    windowTarget?.removeEventListener('blur', handleWindowBlur);
    documentTarget?.removeEventListener('visibilitychange', handleVisibilityChange);
  };

  const stopHold = (notify = true): void => {
    if (activePointerId === null && initialDelayTimer === null && repeatTimer === null) {
      if (suppressedPointerId === null) {
        detachGlobalListeners();
      }
      return;
    }
    const repeated = didRepeat;
    activePointerId = null;
    didRepeat = false;
    clearHoldTimers();
    if (suppressedPointerId === null) {
      detachGlobalListeners();
    }
    if (notify) {
      onEnd?.(repeated);
    }
  };

  const releasePointerGesture = (notifyHoldEnd = true): void => {
    stopHold(notifyHoldEnd);
    suppressedPointerId = null;
    detachGlobalListeners();
    if (suppressNextClick) {
      scheduleSuppressClear(CLICK_SUPPRESS_CLEAR_MS);
    }
  };

  const cancel = (): void => {
    clearSuppressResetTimer();
    suppressNextClick = false;
    suppressedPointerId = null;
    stopHold(false);
    detachGlobalListeners();
  };

  const handlePointerDown: EventListener = (event) => {
    const pointerEvent = event as unknown as PointerEventLike;
    if (button.disabled) return;
    if (!pointerEvent.isPrimary) return;
    if (pointerEvent.pointerType === 'mouse' && pointerEvent.button !== 0) return;

    releasePointerGesture(false);
    clearSuppressResetTimer();
    activePointerId = pointerEvent.pointerId;
    suppressedPointerId = pointerEvent.pointerId;
    didRepeat = false;
    suppressNextClick = true;
    attachGlobalListeners();

    const canContinue = onStep();
    if (!canContinue) {
      activePointerId = null;
      didRepeat = false;
      onEnd?.(false);
      return;
    }

    initialDelayTimer = setTimeout(() => {
      initialDelayTimer = null;
      repeatTimer = setInterval(() => {
        if (button.disabled) {
          stopHold();
          return;
        }
        didRepeat = true;
        if (!onStep()) {
          stopHold();
        }
      }, repeatIntervalMs);
    }, initialDelayMs);
  };

  const handlePointerMove: EventListener = (event) => {
    const pointerEvent = event as unknown as PointerEventLike;
    if (activePointerId === null || pointerEvent.pointerId !== activePointerId) return;
    const rect = button.getBoundingClientRect();
    if (
      pointerEvent.clientX < rect.left ||
      pointerEvent.clientX > rect.right ||
      pointerEvent.clientY < rect.top ||
      pointerEvent.clientY > rect.bottom
    ) {
      stopHold();
    }
  };

  const handleButtonPointerEnd: EventListener = (event) => {
    const pointerEvent = event as unknown as PointerEventLike;
    if (isTrackedPointer(pointerEvent.pointerId)) {
      releasePointerGesture();
    }
  };

  const handlePointerLeave: EventListener = () => {
    if (activePointerId !== null) {
      stopHold();
    }
  };

  const handleButtonBlur: EventListener = () => {
    if (activePointerId !== null) {
      stopHold();
    }
  };

  const handleContextMenu: EventListener = (event) => {
    event.preventDefault();
  };

  const handleClick: EventListener = () => {
    if (suppressNextClick) {
      clearSuppressResetTimer();
      suppressNextClick = false;
      suppressedPointerId = null;
      if (activePointerId === null) {
        detachGlobalListeners();
      }
      return;
    }
    if (button.disabled) return;
    onStep();
    onEnd?.(false);
  };

  button.addEventListener('pointerdown', handlePointerDown);
  button.addEventListener('pointermove', handlePointerMove);
  button.addEventListener('pointerup', handleButtonPointerEnd);
  button.addEventListener('pointercancel', handleButtonPointerEnd);
  button.addEventListener('pointerleave', handlePointerLeave);
  button.addEventListener('lostpointercapture', handlePointerLeave);
  button.addEventListener('blur', handleButtonBlur);
  button.addEventListener('contextmenu', handleContextMenu);
  button.addEventListener('click', handleClick);

  const destroy = (): void => {
    cancel();
    button.removeEventListener('pointerdown', handlePointerDown);
    button.removeEventListener('pointermove', handlePointerMove);
    button.removeEventListener('pointerup', handleButtonPointerEnd);
    button.removeEventListener('pointercancel', handleButtonPointerEnd);
    button.removeEventListener('pointerleave', handlePointerLeave);
    button.removeEventListener('lostpointercapture', handlePointerLeave);
    button.removeEventListener('blur', handleButtonBlur);
    button.removeEventListener('contextmenu', handleContextMenu);
    button.removeEventListener('click', handleClick);
  };

  return { cancel, destroy };
}
