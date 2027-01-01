import { visionProfileForAge, type DistanceMode, type InfantVisionProfile } from '../visionModel';
import type { InfantRenderer, RenderRequest } from './rendererTypes';
import { clampByte, drawVideoCover, ensureBufferSize } from './shared';

function applyInfantPixelModel(
  original: ImageData,
  blurred: ImageData,
  profile: InfantVisionProfile,
): ImageData {
  const out = new ImageData(original.width, original.height);
  const source = original.data;
  const soft = blurred.data;
  const target = out.data;
  const width = original.width;
  const height = original.height;
  const centerX = width / 2;
  const centerY = height / 2;
  const maxRadius = Math.hypot(centerX, centerY);
  const noiseTime = performance.now() * 0.03;

  for (let index = 0; index < source.length; index += 4) {
    const pixel = index / 4;
    const x = pixel % width;
    const y = Math.floor(pixel / width);
    const radius = Math.hypot(x - centerX, y - centerY) / maxRadius;
    const edgeLoss = profile.peripheralFalloff * Math.max(0, radius - 0.42) ** 1.7;
    const localDetailMix = Math.max(0, profile.detailMix - edgeLoss);

    let r = soft[index] * (1 - localDetailMix) + source[index] * localDetailMix;
    let g = soft[index + 1] * (1 - localDetailMix) + source[index + 1] * localDetailMix;
    let b = soft[index + 2] * (1 - localDetailMix) + source[index + 2] * localDetailMix;

    const softLuma = 0.2126 * soft[index] + 0.7152 * soft[index + 1] + 0.0722 * soft[index + 2];
    const broadShapeSignal = (softLuma - 128) * profile.lowFrequencyBoost * (1 - localDetailMix * 0.45);
    r += broadShapeSignal;
    g += broadShapeSignal;
    b += broadShapeSignal;

    const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const redGreen = ((r - g) * profile.redGreenGain) / 2;
    const blueYellow = (b - (r + g) / 2) * profile.blueYellowGain;

    r = luma + redGreen - blueYellow * 0.18;
    g = luma - redGreen - blueYellow * 0.18;
    b = luma + blueYellow * 0.82;

    r = luma + (r - luma) * profile.saturation;
    g = luma + (g - luma) * profile.saturation;
    b = luma + (b - luma) * profile.saturation;

    r = 128 + (r - 128) * profile.contrast;
    g = 128 + (g - 128) * profile.contrast;
    b = 128 + (b - 128) * profile.contrast;

    r = r * (1 - profile.veilingLight) + 245 * profile.veilingLight;
    g = g * (1 - profile.veilingLight) + 241 * profile.veilingLight;
    b = b * (1 - profile.veilingLight) + 232 * profile.veilingLight;

    if (profile.noise > 0) {
      const pseudoNoise = (((x * 12.9898 + y * 78.233 + noiseTime) % 1) - 0.5) * profile.noise;
      r += pseudoNoise;
      g += pseudoNoise;
      b += pseudoNoise;
    }

    target[index] = clampByte(r);
    target[index + 1] = clampByte(g);
    target[index + 2] = clampByte(b);
    target[index + 3] = 255;
  }

  return out;
}

function applyLightSensitivityOverlay(context: CanvasRenderingContext2D, profile: InfantVisionProfile): void {
  const { width, height } = context.canvas;
  if (profile.veilingLight > 0.01) {
    const glow = context.createRadialGradient(
      width * 0.52,
      height * 0.42,
      0,
      width * 0.52,
      height * 0.42,
      Math.max(width, height) * 0.72,
    );
    glow.addColorStop(0, `rgba(255, 248, 235, ${profile.veilingLight * 0.42})`);
    glow.addColorStop(1, 'rgba(255, 248, 235, 0)');
    context.fillStyle = glow;
    context.fillRect(0, 0, width, height);
  }

  if (profile.peripheralFalloff > 0.01) {
    const vignette = context.createRadialGradient(
      width / 2,
      height / 2,
      Math.min(width, height) * 0.16,
      width / 2,
      height / 2,
      Math.max(width, height) * 0.72,
    );
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignette.addColorStop(1, `rgba(31, 23, 21, ${profile.peripheralFalloff * 0.45})`);
    context.fillStyle = vignette;
    context.fillRect(0, 0, width, height);
  }
}

export function createLegacyRenderer(): InfantRenderer {
  const sourceCanvas = document.createElement('canvas');
  const blurCanvas = document.createElement('canvas');

  return {
    id: 'legacy',
    label: 'Current View',
    shortLabel: 'Current',
    getModeNote(ageMonths: number, distanceMode: DistanceMode): string {
      const profile = visionProfileForAge(ageMonths, distanceMode);
      return `Current view: ${profile.modelNote} ${profile.citationNote}`;
    },
    render({ video, targetCanvas, ageMonths, distanceMode }: RenderRequest): boolean {
      const width = targetCanvas.width;
      const height = targetCanvas.height;
      if (!video.videoWidth || !video.videoHeight || !width || !height) return false;

      const targetContext = targetCanvas.getContext('2d', { alpha: false });
      if (!targetContext) return false;

      const sourceContext = ensureBufferSize(sourceCanvas, width, height);
      const blurContext = ensureBufferSize(blurCanvas, width, height);
      const profile = visionProfileForAge(ageMonths, distanceMode);
      const blurPx = profile.blurPxAt720p * (height / 720);

      sourceContext.clearRect(0, 0, width, height);
      drawVideoCover(video, sourceContext, width, height);

      blurContext.save();
      blurContext.clearRect(0, 0, width, height);
      blurContext.filter = `blur(${blurPx.toFixed(2)}px)`;
      blurContext.drawImage(sourceCanvas, 0, 0);
      blurContext.restore();
      blurContext.filter = 'none';

      const original = sourceContext.getImageData(0, 0, width, height);
      const blurred = blurContext.getImageData(0, 0, width, height);
      const processed = applyInfantPixelModel(original, blurred, profile);

      targetContext.putImageData(processed, 0, 0);
      applyLightSensitivityOverlay(targetContext, profile);
      return true;
    },
  };
}
