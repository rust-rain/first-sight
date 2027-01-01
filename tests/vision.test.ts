import { describe, expect, it, vi } from 'vitest';
import { clampAge, filterValuesForAge, scientificVisionProfileForAge, visionProfileForAge } from '../src/visionModel';
import { clampByte, drawVideoCover } from '../src/renderers/shared';

describe.each([visionProfileForAge, scientificVisionProfileForAge])('vision profiles', (profile) => {
  it('increases acuity and never increases blur with age', () => {
    for (let age = 1; age <= 12; age++) {
      expect(profile(age).acuity).toBeGreaterThan(profile(age - 1).acuity);
      expect(profile(age).blurPxAt720p).toBeLessThanOrEqual(profile(age - 1).blurPxAt720p);
    }
  });
  it('develops red-green ahead of blue-yellow', () => {
    for (const age of [0, 1, 2, 3]) {
      expect(profile(age).redGreenGain).toBeGreaterThan(profile(age).blueYellowGain);
    }
  });
  it('makes nearby newborn detail clearer than distant detail', () => {
    expect(profile(0, 'near').effectiveCyclesPerDegree).toBeGreaterThan(profile(0, 'far').effectiveCyclesPerDegree);
    expect(profile(0, 'near').blurPxAt720p).toBeLessThan(profile(0, 'far').blurPxAt720p);
  });
  it('clamps ages outside the first year to the endpoints', () => {
    expect(profile(-10)).toEqual(profile(0));
    expect(profile(30)).toEqual(profile(12));
    for (const age of [0, 12]) {
      const p = profile(age);
      expect(p.ageMonths).toBe(age);
      for (const key of ['acuity', 'contrast', 'saturation', 'redGreenGain', 'blueYellowGain', 'detailMix'] as const) {
        expect(p[key]).toBeGreaterThanOrEqual(0);
        expect(p[key]).toBeLessThanOrEqual(1);
      }
      expect(Number.isFinite(p.blurPxAt720p)).toBe(true);
    }
  });
});

it('reduces scientific blur until the pixel-grid cutoff, then holds it constant', () => {
  for (let age = 1; age <= 9; age++) {
    expect(scientificVisionProfileForAge(age).blurPxAt720p)
      .toBeLessThan(scientificVisionProfileForAge(age - 1).blurPxAt720p);
  }
  const cappedBlur = scientificVisionProfileForAge(9).blurPxAt720p;
  for (let age = 10; age <= 12; age++) {
    expect(scientificVisionProfileForAge(age).blurPxAt720p).toBe(cappedBlur);
  }
});

it('strictly reduces legacy blur throughout the first year', () => {
  for (let age = 1; age <= 12; age++) {
    expect(visionProfileForAge(age).blurPxAt720p).toBeLessThan(visionProfileForAge(age - 1).blurPxAt720p);
  }
});

describe('model and renderer helpers', () => {
  it('clamps age and interpolates filter values at boundaries', () => {
    expect(clampAge(-1)).toBe(0);
    expect(clampAge(13)).toBe(12);
    expect(filterValuesForAge(-1)).toEqual(filterValuesForAge(0));
    expect(filterValuesForAge(13)).toEqual(filterValuesForAge(12));
  });
  it('limits pixel values', () => {
    expect([-10, 128, 300].map(clampByte)).toEqual([0, 128, 255]);
  });
  it('centers a landscape video crop and mirrors it', () => {
    const context = { save: vi.fn(), translate: vi.fn(), scale: vi.fn(), drawImage: vi.fn(), restore: vi.fn() };
    const video = { videoWidth: 1920, videoHeight: 1080 };
    drawVideoCover(video as HTMLVideoElement, context as unknown as CanvasRenderingContext2D, 100, 100);
    expect(context.scale).toHaveBeenCalledWith(-1, 1);
    expect(context.drawImage).toHaveBeenCalledWith(video, 420, 0, 1080, 1080, 0, 0, 100, 100);
  });
});
