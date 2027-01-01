import './styles.css';
import { currentStage, formatAge, type DistanceMode } from './visionModel';
import { createLegacyRenderer } from './renderers/legacyRenderer';
import { createScientificRenderer } from './renderers/scientificRenderer';
import { drawRoundedRect, resizeCanvasToDisplaySize } from './renderers/shared';
import type { InfantRenderer, RendererId } from './renderers/rendererTypes';
import { scienceFormulas, scienceReferences } from './science/content';

type AppState = 'idle' | 'starting-camera' | 'camera-running' | 'error' | 'captured';
type LayoutMode = 'single' | 'compare';

const renderers: Record<RendererId, InfantRenderer> = {
  legacy: createLegacyRenderer(),
  scientific: createScientificRenderer(),
};

const video = document.querySelector<HTMLVideoElement>('#camera')!;
const previewCurrent = document.querySelector<HTMLCanvasElement>('#previewCurrent')!;
const previewScientific = document.querySelector<HTMLCanvasElement>('#previewScientific')!;
const canvas = document.querySelector<HTMLCanvasElement>('#captureCanvas')!;
const startCameraButton = document.querySelector<HTMLButtonElement>('#startCamera')!;
const cameraEmpty = document.querySelector<HTMLDivElement>('#cameraEmpty')!;
const cameraEmptyText = cameraEmpty.querySelector('span')!;
const ageSlider = document.querySelector<HTMLInputElement>('#ageSlider')!;
const ageOutput = document.querySelector<HTMLOutputElement>('#ageOutput')!;
const stageTitle = document.querySelector<HTMLHeadingElement>('#stageTitle')!;
const stageFact = document.querySelector<HTMLParagraphElement>('#stageFact')!;
const captureButton = document.querySelector<HTMLButtonElement>('#captureButton')!;
const shareButton = document.querySelector<HTMLButtonElement>('#shareButton')!;
const presetRow = document.querySelector<HTMLDivElement>('#presetRow')!;
const currentViewButton = document.querySelector<HTMLButtonElement>('#currentViewButton')!;
const scientificViewButton = document.querySelector<HTMLButtonElement>('#scientificViewButton')!;
const singleModeButton = document.querySelector<HTMLButtonElement>('#singleModeButton')!;
const compareModeButton = document.querySelector<HTMLButtonElement>('#compareModeButton')!;
const distanceModeSelect = document.querySelector<HTMLSelectElement>('#distanceMode')!;
const modeNote = document.querySelector<HTMLParagraphElement>('#modeNote')!;
const previewGrid = document.querySelector<HTMLDivElement>('#previewGrid')!;
const scienceFormulasList = document.querySelector<HTMLDivElement>('#scienceFormulas')!;
const scienceReferencesList = document.querySelector<HTMLUListElement>('#scienceReferences')!;

let latestCapture: Blob | null = null;
let appState: AppState = 'idle';
let activeRendererId: RendererId = 'legacy';
let layoutMode: LayoutMode = 'single';
let distanceMode: DistanceMode = 'near';
let animationFrame = 0;
let lastRenderMs = 0;

function setAppState(nextState: AppState, message?: string): void {
  appState = nextState;
  const cameraIsRunning = appState === 'camera-running' || appState === 'captured';
  const isStarting = appState === 'starting-camera';

  startCameraButton.disabled = isStarting;
  startCameraButton.textContent = isStarting ? 'Starting…' : 'Start camera';
  captureButton.disabled = !cameraIsRunning;
  shareButton.disabled = !latestCapture;

  cameraEmpty.classList.toggle('hidden', cameraIsRunning);
  if (message) cameraEmptyText.textContent = message;
}

function clearCapture(): void {
  latestCapture = null;
  shareButton.disabled = true;
}

function updatePreviewModeUi(): void {
  currentViewButton.setAttribute('aria-pressed', String(activeRendererId === 'legacy'));
  scientificViewButton.setAttribute('aria-pressed', String(activeRendererId === 'scientific'));
  singleModeButton.setAttribute('aria-pressed', String(layoutMode === 'single'));
  compareModeButton.setAttribute('aria-pressed', String(layoutMode === 'compare'));
  previewGrid.dataset.layout = layoutMode;

  const currentPanel = previewCurrent.closest<HTMLElement>('.preview-panel');
  const scientificPanel = previewScientific.closest<HTMLElement>('.preview-panel');
  if (currentPanel) currentPanel.hidden = layoutMode === 'single' && activeRendererId !== 'legacy';
  if (scientificPanel) scientificPanel.hidden = layoutMode === 'single' && activeRendererId !== 'scientific';
}

function updateModeNote(): void {
  if (layoutMode === 'compare') {
    modeNote.textContent = `${renderers.legacy.shortLabel} vs ${renderers.scientific.shortLabel}: same camera frame, same age, same distance assumption.`;
    return;
  }

  modeNote.textContent = renderers[activeRendererId].getModeNote(Number(ageSlider.value), distanceMode);
}

function updateSimulation(): void {
  const age = Number(ageSlider.value);
  ageOutput.value = formatAge(age);

  const stage = currentStage(age);
  stageTitle.textContent = stage.title;
  stageFact.textContent = stage.fact;

  updatePreviewModeUi();
  updateModeNote();
}

function setActiveRenderer(nextRendererId: RendererId): void {
  activeRendererId = nextRendererId;
  clearCapture();
  updateSimulation();
}

function setLayoutMode(nextMode: LayoutMode): void {
  layoutMode = nextMode;
  clearCapture();
  updateSimulation();
  resizeRenderTargets();
}

function resizeRenderTargets(): void {
  resizeCanvasToDisplaySize(previewCurrent);
  resizeCanvasToDisplaySize(previewScientific);
}

function renderOne(rendererId: RendererId, targetCanvas: HTMLCanvasElement): boolean {
  return renderers[rendererId].render({
    video,
    targetCanvas,
    ageMonths: Number(ageSlider.value),
    distanceMode,
  });
}

function renderFrame(timestamp = 0): void {
  if (appState === 'camera-running' || appState === 'captured') {
    if (timestamp - lastRenderMs > 66) {
      lastRenderMs = timestamp;
      if (layoutMode === 'compare') {
        renderOne('legacy', previewCurrent);
        renderOne('scientific', previewScientific);
      } else {
        renderOne(activeRendererId, activeRendererId === 'legacy' ? previewCurrent : previewScientific);
      }
    }
  }

  animationFrame = requestAnimationFrame(renderFrame);
}

async function startCamera(): Promise<void> {
  if (appState === 'starting-camera') return;

  clearCapture();
  setAppState('starting-camera', 'Requesting camera permission…');

  try {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('Camera APIs are unavailable in this browser. Try a modern mobile browser over HTTPS or localhost.');
    }

    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: 'environment',
        width: { ideal: 1280 },
        height: { ideal: 720 },
      },
      audio: false,
    });

    video.srcObject = stream;
    await video.play();
    setAppState('camera-running');
  } catch (error) {
    console.error(error);
    const reason = error instanceof Error ? error.message : 'Camera permission failed.';
    setAppState('error', `${reason} Camera access usually requires localhost or HTTPS.`);
  }
}

function drawPreviewLabel(
  context: CanvasRenderingContext2D,
  label: string,
  width: number,
  tone: 'current' | 'scientific',
): void {
  const pillHeight = Math.max(40, Math.round(width * 0.052));
  const pillWidth = Math.max(150, Math.round(width * 0.24));
  const x = 18;
  const y = 18;
  drawRoundedRect(context, x, y, pillWidth, pillHeight, pillHeight / 2);
  context.fillStyle = tone === 'current' ? 'rgba(48, 29, 24, 0.82)' : 'rgba(95, 70, 181, 0.85)';
  context.fill();
  context.fillStyle = '#fff7f0';
  context.font = `700 ${Math.max(15, Math.round(width * 0.018))}px system-ui, sans-serif`;
  context.fillText(label, x + 18, y + pillHeight * 0.62);
}

function drawCaptureOverlay(context: CanvasRenderingContext2D, width: number, height: number): void {
  const padding = Math.max(24, Math.round(width * 0.03));
  const cardHeight = Math.max(132, Math.round(height * 0.16));
  const cardY = height - cardHeight - padding;
  const cardRadius = Math.max(22, Math.round(width * 0.025));
  const distanceLabel = distanceMode === 'near' ? 'near' : distanceMode;
  const modeLabel =
    layoutMode === 'compare'
      ? 'Current vs Scientific V2'
      : `${renderers[activeRendererId].shortLabel} · ${distanceLabel}`;

  const fade = context.createLinearGradient(0, cardY - padding * 2, 0, height);
  fade.addColorStop(0, 'rgba(0, 0, 0, 0)');
  fade.addColorStop(1, 'rgba(24, 12, 9, 0.64)');
  context.fillStyle = fade;
  context.fillRect(0, cardY - padding * 2, width, height - cardY + padding * 2);

  drawRoundedRect(context, padding, cardY, width - padding * 2, cardHeight, cardRadius);
  context.fillStyle = 'rgba(255, 247, 240, 0.9)';
  context.fill();

  context.fillStyle = '#8f4d36';
  context.font = `700 ${Math.max(15, Math.round(width * 0.017))}px system-ui, sans-serif`;
  context.fillText('PRO BABY EYES', padding * 1.55, cardY + cardHeight * 0.31);

  context.fillStyle = '#301d18';
  context.font = `800 ${Math.max(24, Math.round(width * 0.032))}px system-ui, sans-serif`;
  context.fillText(`${ageOutput.value} · ${modeLabel}`, padding * 1.55, cardY + cardHeight * 0.61);

  context.fillStyle = '#66483e';
  context.font = `500 ${Math.max(14, Math.round(width * 0.015))}px system-ui, sans-serif`;
  context.fillText('Research-informed educational simulation — not medical advice', padding * 1.55, cardY + cardHeight * 0.82);
}

function drawSingleCapture(): boolean {
  const sourceCanvas = activeRendererId === 'legacy' ? previewCurrent : previewScientific;
  const context = canvas.getContext('2d');
  if (!context || sourceCanvas.width === 0 || sourceCanvas.height === 0) return false;

  canvas.width = sourceCanvas.width;
  canvas.height = sourceCanvas.height;
  context.drawImage(sourceCanvas, 0, 0);
  drawPreviewLabel(context, renderers[activeRendererId].shortLabel, canvas.width, activeRendererId === 'legacy' ? 'current' : 'scientific');
  drawCaptureOverlay(context, canvas.width, canvas.height);
  return true;
}

function drawCompareCapture(): boolean {
  const context = canvas.getContext('2d');
  if (!context || previewCurrent.width === 0 || previewScientific.width === 0) return false;

  const gap = 20;
  const width = previewCurrent.width + previewScientific.width + gap;
  const height = Math.max(previewCurrent.height, previewScientific.height);
  canvas.width = width;
  canvas.height = height;

  context.fillStyle = '#1f1715';
  context.fillRect(0, 0, width, height);
  context.drawImage(previewCurrent, 0, 0, previewCurrent.width, height);
  context.drawImage(previewScientific, previewCurrent.width + gap, 0, previewScientific.width, height);
  drawPreviewLabel(context, renderers.legacy.shortLabel, width, 'current');
  context.save();
  context.translate(previewCurrent.width + gap, 0);
  drawPreviewLabel(context, renderers.scientific.shortLabel, width, 'scientific');
  context.restore();
  drawCaptureOverlay(context, canvas.width, canvas.height);
  return true;
}

async function captureImage(): Promise<void> {
  const didDraw = layoutMode === 'compare' ? drawCompareCapture() : drawSingleCapture();
  if (captureButton.disabled || !didDraw) return;
  latestCapture = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png', 0.95));
  setAppState(latestCapture ? 'captured' : 'camera-running');
}

async function shareImage(): Promise<void> {
  if (!latestCapture) return;
  const file = new File(
    [latestCapture],
    `pro-baby-eyes-${ageSlider.value}-months-${layoutMode === 'compare' ? 'compare-current-scientific' : activeRendererId}-${distanceMode}.png`,
    { type: 'image/png' },
  );

  if (navigator.canShare?.({ files: [file] })) {
    await navigator.share({
      title: 'Pro Baby Eyes',
      text: `A research-informed baby-vision simulation at ${ageOutput.value}.`,
      files: [file],
    });
    return;
  }

  const url = URL.createObjectURL(latestCapture);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.click();
  URL.revokeObjectURL(url);
}

function populateScienceSection(): void {
  scienceFormulasList.innerHTML = '';
  scienceReferencesList.innerHTML = '';

  for (const item of scienceFormulas) {
    const article = document.createElement('article');
    article.className = 'science-card';
    article.innerHTML = `
      <h3>${item.title}</h3>
      <code>${item.formula}</code>
      <p>${item.explanation}</p>
    `;
    scienceFormulasList.append(article);
  }

  for (const item of scienceReferences) {
    const li = document.createElement('li');
    li.innerHTML = `<a href="${item.url}" target="_blank" rel="noreferrer">${item.title}</a><span>${item.usedFor}</span>`;
    scienceReferencesList.append(li);
  }
}

for (const preset of [0, 3, 6, 12]) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = `${preset}m`;
  button.addEventListener('click', () => {
    ageSlider.value = String(preset);
    clearCapture();
    updateSimulation();
  });
  presetRow.append(button);
}

startCameraButton.addEventListener('click', () => void startCamera());
ageSlider.addEventListener('input', () => {
  clearCapture();
  updateSimulation();
});
captureButton.addEventListener('click', () => void captureImage());
shareButton.addEventListener('click', () => void shareImage());
currentViewButton.addEventListener('click', () => setActiveRenderer('legacy'));
scientificViewButton.addEventListener('click', () => setActiveRenderer('scientific'));
singleModeButton.addEventListener('click', () => setLayoutMode('single'));
compareModeButton.addEventListener('click', () => setLayoutMode('compare'));
distanceModeSelect.addEventListener('change', () => {
  distanceMode = distanceModeSelect.value as DistanceMode;
  clearCapture();
  updateSimulation();
});
window.addEventListener('resize', resizeRenderTargets);

populateScienceSection();
updateSimulation();
setAppState('idle', 'Camera preview');
resizeRenderTargets();
animationFrame = requestAnimationFrame(renderFrame);
window.addEventListener('pagehide', () => cancelAnimationFrame(animationFrame));
