import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AGE_STEP_STORAGE_KEY,
  DAYS_PER_MONTH,
  MAX_AGE_DAYS,
  clampAgeDays,
  daysToMonths,
  formatAgeDays,
  formatAgeSlug,
  isPresetActive,
  loadAgeStepId,
  monthsToDays,
  normalizeSliderDays,
  saveAgeStepId,
  stepAgeDays,
  type AgeStepId,
  type StorageLike,
} from '../src/age';
import {
  bindHoldRepeat,
  type HoldRepeatButton,
  type HoldRepeatDocument,
  type HoldRepeatEventTarget,
} from '../src/holdRepeat';

type ListenerMap = Map<string, Set<EventListenerOrEventListenerObject>>;

function createEventTarget(): HoldRepeatEventTarget & {
  dispatch: (type: string, event?: Record<string, unknown>) => void;
} {
  const listeners: ListenerMap = new Map();
  return {
    addEventListener(type, listener) {
      let set = listeners.get(type);
      if (!set) {
        set = new Set();
        listeners.set(type, set);
      }
      set.add(listener);
    },
    removeEventListener(type, listener) {
      listeners.get(type)?.delete(listener);
    },
    dispatch(type, event = {}) {
      const set = listeners.get(type);
      if (!set) return;
      const evt = {
        type,
        preventDefault: vi.fn(),
        ...event,
      } as unknown as Event;
      for (const listener of [...set]) {
        if (typeof listener === 'function') {
          listener(evt);
        } else {
          listener.handleEvent(evt);
        }
      }
    },
  };
}

function createMockButton(rect = { left: 10, right: 60, top: 20, bottom: 64 }): HoldRepeatButton & {
  dispatch: (type: string, event?: Record<string, unknown>) => void;
} {
  const target = createEventTarget();
  return {
    ...target,
    disabled: false,
    getBoundingClientRect: () => rect,
  };
}

describe('day-based age math', () => {
  it('uses 365.25 / 12 days per month with exact month round-trips', () => {
    expect(DAYS_PER_MONTH).toBe(365.25 / 12);
    expect(DAYS_PER_MONTH).toBe(30.4375);

    for (let month = 0; month <= 12; month++) {
      const days = monthsToDays(month);
      expect(daysToMonths(days)).toBe(month);
    }
  });

  it('adds 12 weekly taps with zero rounding drift', () => {
    let days = 0;
    for (let i = 0; i < 12; i++) {
      days = stepAgeDays(days, 1, '1w');
    }
    expect(days).toBe(84);
    expect(formatAgeDays(days)).toBe('12 weeks');
  });

  it('returns to the exact starting age after stepping forward and back', () => {
    const stepIds: AgeStepId[] = ['1d', '3d', '1w', '1m'];
    const starts = [0, monthsToDays(3), monthsToDays(6)];

    for (const start of starts) {
      for (const stepId of stepIds) {
        const steps = stepId === '1m' ? 5 : 12;
        let days = start;
        for (let i = 0; i < steps; i++) {
          days = stepAgeDays(days, 1, stepId);
        }
        for (let i = 0; i < steps; i++) {
          days = stepAgeDays(days, -1, stepId);
        }
        expect(days).toBe(start);
      }
    }
  });

  it('steps exactly across 12 months and back to newborn', () => {
    let days = 0;
    for (let i = 0; i < 12; i++) {
      days = stepAgeDays(days, 1, '1m');
    }
    expect(days).toBe(MAX_AGE_DAYS);
    expect(formatAgeDays(days)).toBe('12 months');

    for (let i = 0; i < 12; i++) {
      days = stepAgeDays(days, -1, '1m');
    }
    expect(days).toBe(0);
    expect(formatAgeDays(days)).toBe('Newborn');
  });

  it('clamps boundaries and handles non-finite values', () => {
    expect(clampAgeDays(-5)).toBe(0);
    expect(clampAgeDays(500)).toBe(MAX_AGE_DAYS);
    expect(clampAgeDays(Number.NaN)).toBe(0);
    expect(clampAgeDays(Number.POSITIVE_INFINITY)).toBe(0);
    expect(stepAgeDays(0, -1, '1w')).toBe(0);
    expect(stepAgeDays(MAX_AGE_DAYS, 1, '1w')).toBe(MAX_AGE_DAYS);
    expect(stepAgeDays(MAX_AGE_DAYS - 2, 1, '1w')).toBe(MAX_AGE_DAYS);
    expect(stepAgeDays(2, -1, '1w')).toBe(0);
  });

  it('matches presets strictly without lighting up nearby stepped days', () => {
    expect(isPresetActive(0, 0)).toBe(true);
    expect(isPresetActive(1, 0)).toBe(false);
    expect(isPresetActive(91, 3)).toBe(false);
    expect(isPresetActive(monthsToDays(3), 3)).toBe(true);
    expect(isPresetActive(monthsToDays(3) + 1, 3)).toBe(false);
    expect(isPresetActive(364, 12)).toBe(false);
    expect(isPresetActive(MAX_AGE_DAYS, 12)).toBe(true);
  });

  it('normalizes user slider positions cleanly at the endpoints', () => {
    expect(normalizeSliderDays(-1)).toBe(0);
    expect(normalizeSliderDays(Number.NaN)).toBe(0);
    expect(normalizeSliderDays(0.4)).toBe(0);
    expect(normalizeSliderDays(1.2)).toBe(1);
    expect(normalizeSliderDays(84.4)).toBe(84);
    expect(normalizeSliderDays(364.8)).toBe(MAX_AGE_DAYS);
    expect(normalizeSliderDays(365.25)).toBe(MAX_AGE_DAYS);
  });
});

describe('parent-friendly age formatting', () => {
  it('formats newborn, days, weeks, and months with weeks', () => {
    const cases: Array<[number, string]> = [
      [0, 'Newborn'],
      [1, '1 day'],
      [2, '2 days'],
      [6, '6 days'],
      [7, '1 week'],
      [8, '1 week, 1 day'],
      [10, '1 week, 3 days'],
      [14, '2 weeks'],
      [84, '12 weeks'],
      [91, '13 weeks'],
      [monthsToDays(3), '3 months'],
      [98, '3 months, 1 week'],
      [monthsToDays(3) + 7, '3 months, 1 week'],
      [monthsToDays(6) - 7, '5 months, 3 weeks'],
      [monthsToDays(6), '6 months'],
      [monthsToDays(12) - 7, '11 months, 3 weeks'],
      [364, '11 months, 4 weeks'],
      [MAX_AGE_DAYS, '12 months'],
    ];

    for (const [days, expected] of cases) {
      expect(formatAgeDays(days)).toBe(expected);
    }
  });

  it('produces unique consecutive labels across every weekly tap up to 12 months', () => {
    const labels: string[] = [];
    for (let week = 0; week <= 52; week++) {
      labels.push(formatAgeDays(week * 7));
    }
    labels.push(formatAgeDays(MAX_AGE_DAYS));

    for (let i = 1; i < labels.length; i++) {
      expect(labels[i]).not.toBe(labels[i - 1]);
    }
  });

  it('never shows 12 months before 365.25 days or 5 weeks after 3 months', () => {
    for (let day = 0; day <= 365; day++) {
      const label = formatAgeDays(day);
      expect(label).not.toBe('12 months');
      if (day >= monthsToDays(3)) {
        expect(label).not.toContain('5 weeks');
      }
    }
  });

  it('creates clean filename slugs', () => {
    expect(formatAgeSlug(0)).toBe('newborn');
    expect(formatAgeSlug(3)).toBe('3-days');
    expect(formatAgeSlug(84)).toBe('12-weeks');
    expect(formatAgeSlug(monthsToDays(3) + 7)).toBe('3-months-1-week');
    expect(formatAgeSlug(MAX_AGE_DAYS)).toBe('12-months');
  });
});

describe('age step storage', () => {
  it('defaults to 1 week and persists valid choices', () => {
    const store = new Map<string, string>();
    const storage: StorageLike = {
      getItem: (key) => store.get(key) ?? null,
      setItem: (key, value) => {
        store.set(key, value);
      },
    };

    expect(loadAgeStepId(() => storage)).toBe('1w');
    for (const stepId of ['1d', '3d', '1w', '1m'] as const) {
      expect(saveAgeStepId(stepId, () => storage)).toBe(true);
      expect(store.get(AGE_STEP_STORAGE_KEY)).toBe(stepId);
      expect(loadAgeStepId(() => storage)).toBe(stepId);
    }

    store.set(AGE_STEP_STORAGE_KEY, 'invalid-step');
    expect(loadAgeStepId(() => storage)).toBe('1w');
  });

  it('falls back safely when storage is missing or throws', () => {
    expect(loadAgeStepId(() => null)).toBe('1w');
    expect(saveAgeStepId('1d', () => null)).toBe(false);

    const throwingGetter = () => {
      throw new Error('SecurityError');
    };
    expect(loadAgeStepId(throwingGetter)).toBe('1w');
    expect(saveAgeStepId('3d', throwingGetter)).toBe(false);

    const throwingStorage: StorageLike = {
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    };
    expect(loadAgeStepId(() => throwingStorage)).toBe('1w');
    expect(saveAgeStepId('1m', () => throwingStorage)).toBe(false);
  });
});

describe('bindHoldRepeat', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  const primaryPointer = (overrides: Record<string, unknown> = {}) => ({
    pointerId: 1,
    isPrimary: true,
    pointerType: 'touch',
    button: 0,
    clientX: 30,
    clientY: 40,
    ...overrides,
  });

  it('steps once on a quick tap even when click follows pointerup', () => {
    vi.useFakeTimers();
    const button = createMockButton();
    const win = createEventTarget();
    const doc = createEventTarget() as HoldRepeatDocument;
    const onStep = vi.fn(() => true);
    const onEnd = vi.fn();

    const controller = bindHoldRepeat(button, { onStep, onEnd, windowTarget: win, documentTarget: doc });
    button.dispatch('pointerdown', primaryPointer());
    button.dispatch('pointerup', primaryPointer());
    button.dispatch('click');
    vi.advanceTimersByTime(1000);

    expect(onStep).toHaveBeenCalledTimes(1);
    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(onEnd).toHaveBeenCalledWith(false);
    controller.destroy();
  });

  it('repeats while held and stops on pointerup', () => {
    vi.useFakeTimers();
    const button = createMockButton();
    const win = createEventTarget();
    const doc = createEventTarget() as HoldRepeatDocument;
    const onStep = vi.fn(() => true);
    const onEnd = vi.fn();

    const controller = bindHoldRepeat(button, {
      onStep,
      onEnd,
      initialDelayMs: 400,
      repeatIntervalMs: 120,
      windowTarget: win,
      documentTarget: doc,
    });

    button.dispatch('pointerdown', primaryPointer());
    expect(onStep).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(399);
    expect(onStep).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(1 + 240);
    expect(onStep).toHaveBeenCalledTimes(3);

    win.dispatch('pointerup', primaryPointer());
    vi.advanceTimersByTime(500);
    expect(onStep).toHaveBeenCalledTimes(3);
    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(onEnd).toHaveBeenCalledWith(true);
    controller.destroy();
  });

  it('stops when a held finger moves outside the button bounds', () => {
    vi.useFakeTimers();
    const button = createMockButton({ left: 10, right: 60, top: 20, bottom: 64 });
    const win = createEventTarget();
    const doc = createEventTarget() as HoldRepeatDocument;
    const onStep = vi.fn(() => true);
    const onEnd = vi.fn();

    const controller = bindHoldRepeat(button, { onStep, onEnd, windowTarget: win, documentTarget: doc });
    button.dispatch('pointerdown', primaryPointer({ clientX: 30, clientY: 40 }));
    vi.advanceTimersByTime(520);
    expect(onStep).toHaveBeenCalledTimes(2);

    button.dispatch('pointermove', primaryPointer({ clientX: 65, clientY: 40 }));
    vi.advanceTimersByTime(600);
    expect(onStep).toHaveBeenCalledTimes(2);
    expect(onEnd).toHaveBeenCalledWith(true);
    controller.destroy();
  });

  it('stops on pointerleave, pointercancel, window blur, hidden document, and boundary return', () => {
    vi.useFakeTimers();
    const triggers: Array<(btn: ReturnType<typeof createMockButton>, win: ReturnType<typeof createEventTarget>, doc: HoldRepeatDocument & { dispatch: (t: string) => void }) => void> = [
      (btn) => btn.dispatch('pointerleave'),
      (btn) => btn.dispatch('pointercancel', primaryPointer()),
      (btn) => btn.dispatch('lostpointercapture'),
      (_btn, win) => win.dispatch('blur'),
      (_btn, _win, doc) => {
        doc.hidden = true;
        doc.dispatch('visibilitychange');
      },
    ];

    for (const trigger of triggers) {
      const button = createMockButton();
      const win = createEventTarget();
      const doc = createEventTarget() as HoldRepeatDocument & { dispatch: (t: string) => void };
      doc.hidden = false;
      const onStep = vi.fn(() => true);
      const controller = bindHoldRepeat(button, { onStep, windowTarget: win, documentTarget: doc });

      button.dispatch('pointerdown', primaryPointer());
      vi.advanceTimersByTime(520);
      const countBeforeStop = onStep.mock.calls.length;
      expect(countBeforeStop).toBe(2);

      trigger(button, win, doc);
      vi.advanceTimersByTime(600);
      expect(onStep).toHaveBeenCalledTimes(countBeforeStop);
      controller.destroy();
    }

    const button = createMockButton();
    const win = createEventTarget();
    const doc = createEventTarget() as HoldRepeatDocument;
    let remaining = 2;
    const onStep = vi.fn(() => {
      remaining -= 1;
      return remaining > 0;
    });
    const controller = bindHoldRepeat(button, { onStep, windowTarget: win, documentTarget: doc });
    button.dispatch('pointerdown', primaryPointer());
    vi.advanceTimersByTime(1000);
    expect(onStep).toHaveBeenCalledTimes(2);
    controller.destroy();
  });

  it('supports native keyboard click events without pointerdown', () => {
    vi.useFakeTimers();
    const button = createMockButton();
    const win = createEventTarget();
    const doc = createEventTarget() as HoldRepeatDocument;
    const onStep = vi.fn(() => true);
    const onEnd = vi.fn();

    const controller = bindHoldRepeat(button, { onStep, onEnd, windowTarget: win, documentTarget: doc });
    button.dispatch('click');
    button.dispatch('click');
    expect(onStep).toHaveBeenCalledTimes(2);
    expect(onEnd).toHaveBeenCalledTimes(2);
    expect(onEnd).toHaveBeenLastCalledWith(false);
    controller.destroy();
  });

  it('keeps click suppression after pointerleave until the pointer releases over the button', () => {
    vi.useFakeTimers();
    const button = createMockButton();
    const win = createEventTarget();
    const doc = createEventTarget() as HoldRepeatDocument;
    const onStep = vi.fn(() => true);
    const onEnd = vi.fn();

    const controller = bindHoldRepeat(button, { onStep, onEnd, windowTarget: win, documentTarget: doc });
    button.dispatch('pointerdown', primaryPointer({ pointerType: 'mouse' }));
    button.dispatch('pointerleave', primaryPointer({ pointerType: 'mouse' }));
    vi.advanceTimersByTime(500);
    button.dispatch('pointerup', primaryPointer({ pointerType: 'mouse' }));
    button.dispatch('click');

    expect(onStep).toHaveBeenCalledTimes(1);
    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(onEnd).toHaveBeenCalledWith(false);
    controller.destroy();
  });

  it('keeps click suppression after pointermove leaves and re-enters before release', () => {
    vi.useFakeTimers();
    const button = createMockButton({ left: 10, right: 60, top: 20, bottom: 64 });
    const win = createEventTarget();
    const doc = createEventTarget() as HoldRepeatDocument;
    const onStep = vi.fn(() => true);
    const onEnd = vi.fn();

    const controller = bindHoldRepeat(button, { onStep, onEnd, windowTarget: win, documentTarget: doc });
    button.dispatch('pointerdown', primaryPointer({ clientX: 30, clientY: 40 }));
    button.dispatch('pointermove', primaryPointer({ clientX: 70, clientY: 40 }));
    vi.advanceTimersByTime(500);
    button.dispatch('pointermove', primaryPointer({ clientX: 30, clientY: 40 }));
    button.dispatch('pointerup', primaryPointer({ clientX: 30, clientY: 40 }));
    button.dispatch('click');

    expect(onStep).toHaveBeenCalledTimes(1);
    expect(onEnd).toHaveBeenCalledTimes(1);
    controller.destroy();
  });

  it('allows keyboard clicks again after releasing outside the button', () => {
    vi.useFakeTimers();
    const button = createMockButton();
    const win = createEventTarget();
    const doc = createEventTarget() as HoldRepeatDocument;
    const onStep = vi.fn(() => true);

    const controller = bindHoldRepeat(button, { onStep, windowTarget: win, documentTarget: doc });
    button.dispatch('pointerdown', primaryPointer());
    button.dispatch('pointerleave', primaryPointer());
    win.dispatch('pointerup', primaryPointer());
    vi.advanceTimersByTime(60);
    button.dispatch('click');

    expect(onStep).toHaveBeenCalledTimes(2);
    controller.destroy();
  });

  it('keeps click suppression when pointerdown hits a boundary and releases later', () => {
    vi.useFakeTimers();
    const button = createMockButton();
    const win = createEventTarget();
    const doc = createEventTarget() as HoldRepeatDocument;
    const onStep = vi.fn(() => false);
    const onEnd = vi.fn();

    const controller = bindHoldRepeat(button, { onStep, onEnd, windowTarget: win, documentTarget: doc });
    button.dispatch('pointerdown', primaryPointer());
    vi.advanceTimersByTime(200);
    button.dispatch('pointerup', primaryPointer());
    button.dispatch('click');

    expect(onStep).toHaveBeenCalledTimes(1);
    expect(onEnd).toHaveBeenCalledTimes(1);
    controller.destroy();
  });

  it('ignores non-primary pointers, right-clicks, and disabled buttons', () => {
    vi.useFakeTimers();
    const button = createMockButton();
    const win = createEventTarget();
    const doc = createEventTarget() as HoldRepeatDocument;
    const onStep = vi.fn(() => true);

    const controller = bindHoldRepeat(button, { onStep, windowTarget: win, documentTarget: doc });
    button.dispatch('pointerdown', primaryPointer({ isPrimary: false }));
    button.dispatch('pointerdown', primaryPointer({ pointerType: 'mouse', button: 2 }));
    button.disabled = true;
    button.dispatch('pointerdown', primaryPointer());
    button.dispatch('click');
    vi.advanceTimersByTime(1000);

    expect(onStep).not.toHaveBeenCalled();
    controller.destroy();
  });
});
