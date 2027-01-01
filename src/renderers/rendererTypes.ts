import type { DistanceMode } from '../visionModel';

export type RendererId = 'legacy' | 'scientific';

export type RenderRequest = {
  video: HTMLVideoElement;
  targetCanvas: HTMLCanvasElement;
  ageMonths: number;
  distanceMode: DistanceMode;
};

export type InfantRenderer = {
  id: RendererId;
  label: string;
  shortLabel: string;
  getModeNote(ageMonths: number, distanceMode: DistanceMode): string;
  render(request: RenderRequest): boolean;
};
