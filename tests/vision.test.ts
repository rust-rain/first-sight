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

describe('research-based pixel color', () => {
  it('keeps saturated newborn red visible, blue and weak colors muted, and grows smoothly with age', async () => {
    const { applyScientificPixelModel } = await import('../src/renderers/scientificRenderer');
    class TestImageData {
      data: Uint8ClampedArray;
      constructor(public width: number, public height: number) { this.data = new Uint8ClampedArray(width * height * 4); }
    }
    vi.stubGlobal('ImageData', TestImageData);
    try {
      const color = (rgb: number[], age: number) => {
        const image = new TestImageData(1, 1);
        image.data.set([...rgb, 255]);
        return applyScientificPixelModel(image as ImageData, image as ImageData, scientificVisionProfileForAge(age)).data;
      };
      const spread = (pixel: Uint8ClampedArray) => Math.max(...pixel.slice(0, 3)) - Math.min(...pixel.slice(0, 3));
      const red = [255, 0, 0];
      expect(spread(color(red, 0))).toBeGreaterThanOrEqual(10);
      expect(spread(color([0, 0, 255], 0))).toBeLessThan(spread(color(red, 0)) / 2);
      expect(spread(color([140, 128, 128], 0))).toBeLessThanOrEqual(2);
      const ballColors = [[173, 33, 33], [145, 24, 28], [205, 50, 45]];
      const redDifference = (pixel: Uint8ClampedArray) => pixel[0] - pixel[1];
      const average = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;
      const newbornBall = average(ballColors.map((rgb) => redDifference(color(rgb, 0))));
      expect(newbornBall).toBeGreaterThanOrEqual(20);
      expect(newbornBall).toBeLessThanOrEqual(30);
      for (const rgb of [[189, 152, 117], [212, 199, 182], [27, 72, 106], [200, 163, 124]]) {
        expect(spread(color(rgb, 0))).toBeLessThanOrEqual(5);
      }
      for (const rgb of ballColors) {
        let previous = redDifference(color(rgb, 0));
        for (let step = 1; step <= 120; step++) {
          const next = redDifference(color(rgb, step / 10));
          expect(next).toBeGreaterThanOrEqual(previous - 1); // Independent 8-bit channel rounding can shift by one.
          previous = next;
        }
      }
      const ages = [0, 0.25, 0.5, 1, 2, 3, 6, 12];
      const colors = ages.map((age) => redDifference(color([180, 30, 30], age)));
      for (let i = 1; i < colors.length; i++) expect(colors[i]).toBeGreaterThanOrEqual(colors[i - 1] - 1);
      expect(colors.at(-1)).toBeGreaterThan(colors[0]);
      expect(spread(color(red, 0.251)) - spread(color(red, 0.249))).toBeLessThanOrEqual(1);
    } finally { vi.unstubAllGlobals(); }
  });
});
