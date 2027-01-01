import { scientificVisionProfileForAge, type DistanceMode, type InfantVisionProfile } from '../visionModel';
import type { InfantRenderer, RenderRequest } from './rendererTypes';
import { clampByte, drawVideoCover, ensureBufferSize } from './shared';

export function applyScientificPixelModel(
  original: ImageData,
  blurred: ImageData,
  profile: InfantVisionProfile,
): ImageData {
  const out = new ImageData(original.width, original.height);
  const source = original.data;
  const soft = blurred.data;
  const target = out.data;
  const baseColor = profile.redGreenGain * profile.saturation;
  const birthProfile = scientificVisionProfileForAge(0);
  const birthColor = birthProfile.redGreenGain * birthProfile.saturation;
  const threeMonthProfile = scientificVisionProfileForAge(3);
  const threeMonthColor = threeMonthProfile.redGreenGain * threeMonthProfile.saturation;
  const earlyBoost = 0.14 * Math.max(0, (threeMonthColor - baseColor) / (threeMonthColor - birthColor));

  for (let index = 0; index < source.length; index += 4) {
    const sourceR = source[index];
    const sourceG = source[index + 1];
    const sourceB = source[index + 2];
    const blurR = soft[index];
    const blurG = soft[index + 1];
    const blurB = soft[index + 2];

    const lumaSource = 0.2126 * sourceR + 0.7152 * sourceG + 0.0722 * sourceB;
    const lumaBlur = 0.2126 * blurR + 0.7152 * blurG + 0.0722 * blurB;
    const lowBand = lumaBlur;
    const highBand = lumaSource - lumaBlur;
    const restoredLuma = lowBand + highBand * profile.detailMix;
    const contrastLuma = 128 + (restoredLuma - 128) * profile.contrast;

    const maxChannel = Math.max(sourceR, sourceG, sourceB);
    const minChannel = Math.min(sourceR, sourceG, sourceB);
    const saturation = maxChannel === 0 ? 0 : (maxChannel - minChannel) / maxChannel;
    const t = Math.max(0, Math.min(1, (saturation - 0.6) / 0.2));
    const redDominance = Math.max(0, Math.min(1, (sourceR - Math.max(sourceG, sourceB)) / 32));
    const saturatedRed = t * t * (3 - 2 * t) * redDominance;
    const redGreen = ((sourceR - sourceG) * (baseColor + earlyBoost * saturatedRed)) / 2;
    const blueYellow = (sourceB - (sourceR + sourceG) / 2) * profile.blueYellowGain;

    let r = contrastLuma + redGreen - blueYellow * 0.16 * profile.saturation;
    let g = contrastLuma - redGreen - blueYellow * 0.16 * profile.saturation;
    let b = contrastLuma + blueYellow * 0.8 * profile.saturation;

    const glareBlend = Math.max(0, ((lumaSource / 255) - 0.72) / 0.28) * profile.veilingLight;
    r = r * (1 - glareBlend) + 245 * glareBlend;
    g = g * (1 - glareBlend) + 242 * glareBlend;
    b = b * (1 - glareBlend) + 236 * glareBlend;

    target[index] = clampByte(r);
    target[index + 1] = clampByte(g);
    target[index + 2] = clampByte(b);
    target[index + 3] = 255;
  }

  return out;
}

function applyScientificOverlay(context: CanvasRenderingContext2D, profile: InfantVisionProfile): void {
  const { width, height } = context.canvas;
  if (profile.veilingLight <= 0.01) return;

  const glow = context.createRadialGradient(
    width * 0.5,
    height * 0.3,
    0,
    width * 0.5,
    height * 0.3,
    Math.max(width, height) * 0.52,
  );
  glow.addColorStop(0, `rgba(255, 250, 240, ${profile.veilingLight * 0.18})`);
  glow.addColorStop(1, 'rgba(255, 250, 240, 0)');
  context.fillStyle = glow;
  context.fillRect(0, 0, width, height);
}

export function createScientificRenderer(): InfantRenderer {
  const sourceCanvas = document.createElement('canvas');
  const blurCanvas = document.createElement('canvas');

  return {
    id: 'scientific',
    label: 'Research-based',
    shortLabel: 'Research-based',
    getModeNote(ageMonths: number, distanceMode: DistanceMode): string {
      const profile = scientificVisionProfileForAge(ageMonths, distanceMode);
      return `Research-based: ${profile.modelNote} ${profile.citationNote}`;
    },
    render({ video, targetCanvas, ageMonths, distanceMode }: RenderRequest): boolean {
      const width = targetCanvas.width;
      const height = targetCanvas.height;
      if (!video.videoWidth || !video.videoHeight || !width || !height) return false;

      const targetContext = targetCanvas.getContext('2d', { alpha: false });
      if (!targetContext) return false;

      const sourceContext = ensureBufferSize(sourceCanvas, width, height);
      const blurContext = ensureBufferSize(blurCanvas, width, height);
      const profile = scientificVisionProfileForAge(ageMonths, distanceMode);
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
      const processed = applyScientificPixelModel(original, blurred, profile);

      targetContext.putImageData(processed, 0, 0);
      applyScientificOverlay(targetContext, profile);
      return true;
    },
  };
}
