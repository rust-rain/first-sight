import './styles.css';
import {
  AGE_PRESET_MONTHS,
  MAX_AGE_DAYS,
  daysToMonths,
  formatAgeDays,
  formatAgeSlug,
  getAgeStepOption,
  isAgeStepId,
  isPresetActive,
  loadAgeStepId,
  monthsToDays,
  normalizeSliderDays,
  saveAgeStepId,
  stepAgeDays,
  type AgeStepId,
} from './age';
import { bindHoldRepeat } from './holdRepeat';
import {
  currentStage,
  scientificVisionProfileForAge,
  visionProfileForAge,
  type DistanceMode,
} from './visionModel';
import { createLegacyRenderer } from './renderers/legacyRenderer';
import { createScientificRenderer } from './renderers/scientificRenderer';
import { drawRoundedRect, resizeCanvasToDisplaySize } from './renderers/shared';
import type { InfantRenderer, RendererId } from './renderers/rendererTypes';
import { scienceFormulas, scienceReferences } from './science/content';

type AppState = 'idle' | 'starting-camera' | 'active' | 'error' | 'captured';
type SourceMode = 'none' | 'camera' | 'example' | 'photo';
type ViewMode = 'scientific' | 'simple' | 'compare';
type FacingMode = 'environment' | 'user';

const VIEW_LABELS: Record<RendererId, string> = {
  scientific: 'Research-based',
  legacy: 'Simple',
};

const DISTANCE_LABELS: Record<DistanceMode, string> = {
  near: 'close face',
  room: 'across a room',
  far: 'far away',
};

const MAX_STATIC_EDGE = 1280;
const IN_APP_BROWSER_RE =
  /FBAN|FBAV|Instagram|Line\/|LinkedInApp|MicroMessenger|BytedanceWebview|TikTok|Snapchat|Twitter|Pinterest|WhatsApp|;\s*wv\)/i;

const renderers: Record<RendererId, InfantRenderer> = {
  legacy: createLegacyRenderer(),
  scientific: createScientificRenderer(),
};

const video = document.querySelector<HTMLVideoElement>('#camera')!;
const previewScientific = document.querySelector<HTMLCanvasElement>('#previewScientific')!;
const previewCurrent = document.querySelector<HTMLCanvasElement>('#previewCurrent')!;
const captureCanvas = document.querySelector<HTMLCanvasElement>('#captureCanvas')!;
const previewGrid = document.querySelector<HTMLDivElement>('#previewGrid')!;

const cameraEmpty = document.querySelector<HTMLDivElement>('#cameraEmpty')!;
const cameraStatusTitle = document.querySelector<HTMLParagraphElement>('#cameraStatusTitle')!;
const cameraStatusDetail = document.querySelector<HTMLParagraphElement>('#cameraStatusDetail')!;
const startCameraButton = document.querySelector<HTMLButtonElement>('#startCamera')!;
const tryExampleButton = document.querySelector<HTMLButtonElement>('#tryExampleButton')!;
const choosePhotoButton = document.querySelector<HTMLButtonElement>('#choosePhotoButton')!;

const sourceToolbar = document.querySelector<HTMLDivElement>('#sourceToolbar')!;
const switchCameraButton = document.querySelector<HTMLButtonElement>('#switchCameraButton')!;
const useCameraButton = document.querySelector<HTMLButtonElement>('#useCameraButton')!;
const toolbarExampleButton = document.querySelector<HTMLButtonElement>('#toolbarExampleButton')!;
const toolbarPhotoButton = document.querySelector<HTMLButtonElement>('#toolbarPhotoButton')!;
const photoInput = document.querySelector<HTMLInputElement>('#photoInput')!;
const inlineNotice = document.querySelector<HTMLParagraphElement>('#inlineNotice')!;

const ageSlider = document.querySelector<HTMLInputElement>('#ageSlider')!;
const ageOutput = document.querySelector<HTMLOutputElement>('#ageOutput')!;
const presetRow = document.querySelector<HTMLDivElement>('#presetRow')!;
const ageStepSelect = document.querySelector<HTMLSelectElement>('#ageStep')!;
const distanceModeSelect = document.querySelector<HTMLSelectElement>('#distanceMode')!;
const scientificViewButton = document.querySelector<HTMLButtonElement>('#scientificViewButton')!;
const simpleViewButton = document.querySelector<HTMLButtonElement>('#simpleViewButton')!;
const compareModeButton = document.querySelector<HTMLButtonElement>('#compareModeButton')!;
const modeNote = document.querySelector<HTMLParagraphElement>('#modeNote')!;
const stageTitle = document.querySelector<HTMLHeadingElement>('#stageTitle')!;
const stageFact = document.querySelector<HTMLParagraphElement>('#stageFact')!;
const captureButton = document.querySelector<HTMLButtonElement>('#captureButton')!;
const shareButton = document.querySelector<HTMLButtonElement>('#shareButton')!;

const scienceFormulasList = document.querySelector<HTMLDivElement>('#scienceFormulas')!;
const scienceReferencesList = document.querySelector<HTMLUListElement>('#scienceReferences')!;
const liveStatus = document.querySelector<HTMLDivElement>('#liveStatus')!;

// Terra's shared drawVideoCover() unconditionally mirrors frames horizontally.
// We render into this offscreen buffer and flip back for the rear camera and static photos.
const renderBufferCanvas = document.createElement('canvas');

// Offscreen canvas acting as a static image source compatible with RenderRequest.video.
const photoSourceCanvas = document.createElement('canvas');
Object.defineProperties(photoSourceCanvas, {
  videoWidth: { get: () => photoSourceCanvas.width },
  videoHeight: { get: () => photoSourceCanvas.height },
});

const presetButtons = new Map<number, HTMLButtonElement>();
const ageMinusButton = document.createElement('button');
const agePlusButton = document.createElement('button');

let activeStream: MediaStream | null = null;
let latestCapture: Blob | null = null;
let appState: AppState = 'idle';
let sourceMode: SourceMode = 'none';
let activeView: ViewMode = 'scientific';
let facingMode: FacingMode = 'environment';
let distanceMode: DistanceMode = 'near';
let ageDays = 0;
let ageStepId: AgeStepId = loadAgeStepId();
let animationFrame = 0;
let lastRenderMs = 0;
let isSwitchingCamera = false;
let sourceRequestId = 0;

function asVideoSource(sourceCanvas: HTMLCanvasElement): HTMLVideoElement {
  return sourceCanvas as unknown as HTMLVideoElement;
}

function isInAppBrowser(): boolean {
  return IN_APP_BROWSER_RE.test(navigator.userAgent);
}

function announce(message: string): void {
  liveStatus.textContent = '';
  requestAnimationFrame(() => {
    liveStatus.textContent = message;
  });
}

function showNotice(message: string | null): void {
  if (!message) {
    inlineNotice.hidden = true;
    inlineNotice.textContent = '';
    return;
  }
  inlineNotice.textContent = message;
  inlineNotice.hidden = false;
}

function stopStreamTracks(stream: MediaStream | null): void {
  if (!stream) return;
  for (const track of stream.getTracks()) {
    track.stop();
  }
}

function stopCameraStream(): void {
  stopStreamTracks(activeStream);
  activeStream = null;
  if (video.srcObject) {
    video.srcObject = null;
  }
}

function updateSourceToolbar(): void {
  const hasSource = sourceMode !== 'none';
  sourceToolbar.hidden = !hasSource;
  switchCameraButton.hidden = sourceMode !== 'camera';
  useCameraButton.hidden = sourceMode === 'camera' || sourceMode === 'none';

  const switchLabel = facingMode === 'environment' ? 'Switch to front camera' : 'Switch to back camera';
  switchCameraButton.setAttribute('aria-label', switchLabel);
  switchCameraButton.disabled = isSwitchingCamera || appState === 'starting-camera';
}

function setAppState(nextState: AppState, title?: string, detail?: string | null): void {
  appState = nextState;
  const isActive = appState === 'active' || appState === 'captured';
  const isStarting = appState === 'starting-camera';

  startCameraButton.disabled = isStarting;
  startCameraButton.textContent = isStarting
    ? 'Starting camera…'
    : appState === 'error'
      ? 'Try again'
      : 'Start camera';
  captureButton.disabled = !isActive;
  shareButton.disabled = !latestCapture;

  cameraEmpty.classList.toggle('hidden', isActive);

  if (title) {
    cameraStatusTitle.textContent = title;
  }

  if (detail) {
    cameraStatusDetail.textContent = detail;
    cameraStatusDetail.hidden = false;
    if (appState === 'error') {
      cameraStatusDetail.setAttribute('role', 'alert');
    } else {
      cameraStatusDetail.removeAttribute('role');
    }
  } else if (detail === null || isActive || appState === 'idle') {
    cameraStatusDetail.textContent = '';
    cameraStatusDetail.hidden = true;
    cameraStatusDetail.removeAttribute('role');
  }

  updateSourceToolbar();
}

function clearCapture(): void {
  latestCapture = null;
  shareButton.disabled = true;
}

function updatePresetButtons(currentAgeDays: number): void {
  for (const [preset, button] of presetButtons.entries()) {
    button.setAttribute('aria-pressed', String(isPresetActive(currentAgeDays, preset)));
  }
}

function updateStepButtons(): void {
  const step = getAgeStepOption(ageStepId);
  ageMinusButton.disabled = ageDays <= 0;
  agePlusButton.disabled = ageDays >= MAX_AGE_DAYS;
  ageMinusButton.setAttribute('aria-label', `Decrease age by ${step.label}`);
  agePlusButton.setAttribute('aria-label', `Increase age by ${step.label}`);
}

function formatModeNote(age: number): string {
  if (activeView === 'compare') {
    return `${VIEW_LABELS.scientific} vs. ${VIEW_LABELS.legacy}: same frame, age, and distance (${DISTANCE_LABELS[distanceMode]}).`;
  }

  const profile =
    activeView === 'scientific'
      ? scientificVisionProfileForAge(age, distanceMode)
      : visionProfileForAge(age, distanceMode);

  if (activeView === 'scientific') {
    return `${VIEW_LABELS.scientific}: about ${profile.effectiveCyclesPerDegree.toFixed(1)} cycles/degree at ${DISTANCE_LABELS[distanceMode]}.`;
  }

  return `${VIEW_LABELS.legacy}: earlier approximation (includes added haze, soft edges, and grain) at ${DISTANCE_LABELS[distanceMode]}.`;
}

function updatePreviewModeUi(): void {
  scientificViewButton.setAttribute('aria-pressed', String(activeView === 'scientific'));
  simpleViewButton.setAttribute('aria-pressed', String(activeView === 'simple'));
  compareModeButton.setAttribute('aria-pressed', String(activeView === 'compare'));
  previewGrid.dataset.layout = activeView === 'compare' ? 'compare' : 'single';

  const scientificPanel = previewScientific.closest<HTMLElement>('.preview-panel');
  const simplePanel = previewCurrent.closest<HTMLElement>('.preview-panel');
  if (scientificPanel) {
    scientificPanel.hidden = activeView === 'simple';
  }
  if (simplePanel) {
    simplePanel.hidden = activeView === 'scientific';
  }
}

function updateSimulation(): void {
  const ageMonths = daysToMonths(ageDays);
  const formattedAge = formatAgeDays(ageDays);
  ageOutput.value = formattedAge;
  ageSlider.value = String(ageDays);
  ageSlider.setAttribute('aria-valuenow', String(Number(ageDays.toFixed(2))));
  ageSlider.setAttribute('aria-valuetext', formattedAge);

  const stage = currentStage(ageMonths);
  stageTitle.textContent = stage.title;
  stageFact.textContent = stage.fact;

  updatePresetButtons(ageDays);
  updateStepButtons();
  updatePreviewModeUi();
  modeNote.textContent = formatModeNote(ageMonths);

  if (sourceMode === 'example' || sourceMode === 'photo') {
    renderCurrentView();
  }
}

function setActiveView(nextView: ViewMode): void {
  activeView = nextView;
  clearCapture();
  showNotice(null);
  updateSimulation();
  resizeRenderTargets();
  if (sourceMode !== 'none') {
    renderCurrentView();
  }
  const viewName = nextView === 'compare' ? 'Compare both views' : `${VIEW_LABELS[nextView === 'simple' ? 'legacy' : 'scientific']} view`;
  announce(viewName);
}

function resizeRenderTargets(): void {
  resizeCanvasToDisplaySize(previewScientific);
  resizeCanvasToDisplaySize(previewCurrent);
}

function activeSourceElement(): HTMLVideoElement | null {
  if (sourceMode === 'camera' && video.videoWidth > 0 && video.videoHeight > 0) {
    return video;
  }
  if ((sourceMode === 'example' || sourceMode === 'photo') && photoSourceCanvas.width > 0 && photoSourceCanvas.height > 0) {
    return asVideoSource(photoSourceCanvas);
  }
  return null;
}

function shouldUnmirror(): boolean {
  return sourceMode !== 'camera' || facingMode === 'environment';
}

function renderOne(rendererId: RendererId, targetCanvas: HTMLCanvasElement): boolean {
  const source = activeSourceElement();
  if (!source || targetCanvas.width === 0 || targetCanvas.height === 0) return false;

  const ageMonths = daysToMonths(ageDays);

  if (!shouldUnmirror()) {
    return renderers[rendererId].render({
      video: source,
      targetCanvas,
      ageMonths,
      distanceMode,
    });
  }

  if (renderBufferCanvas.width !== targetCanvas.width || renderBufferCanvas.height !== targetCanvas.height) {
    renderBufferCanvas.width = targetCanvas.width;
    renderBufferCanvas.height = targetCanvas.height;
  }

  const didRender = renderers[rendererId].render({
    video: source,
    targetCanvas: renderBufferCanvas,
    ageMonths,
    distanceMode,
  });
  if (!didRender) return false;

  const targetContext = targetCanvas.getContext('2d', { alpha: false });
  if (!targetContext) return false;

  targetContext.save();
  targetContext.setTransform(-1, 0, 0, 1, targetCanvas.width, 0);
  targetContext.drawImage(renderBufferCanvas, 0, 0);
  targetContext.restore();
  return true;
}

function renderCurrentView(): void {
  if (activeView === 'compare') {
    renderOne('scientific', previewScientific);
    renderOne('legacy', previewCurrent);
  } else if (activeView === 'scientific') {
    renderOne('scientific', previewScientific);
  } else {
    renderOne('legacy', previewCurrent);
  }
}

function renderFrame(timestamp = 0): void {
  if (sourceMode === 'camera' && (appState === 'active' || appState === 'captured')) {
    if (timestamp - lastRenderMs > 66) {
      lastRenderMs = timestamp;
      renderCurrentView();
    }
  }

  animationFrame = requestAnimationFrame(renderFrame);
}

function describeCameraError(error: unknown): string {
  const name = error instanceof DOMException || error instanceof Error ? error.name : '';
  const inApp = isInAppBrowser();

  if (inApp && (name === 'NotAllowedError' || name === 'SecurityError' || !navigator.mediaDevices?.getUserMedia)) {
    return 'This in-app browser blocks camera access. Open this link in Safari or Chrome instead, or try the example or a photo below.';
  }

  if (!window.isSecureContext) {
    return 'Camera access needs a secure HTTPS address. Open the HTTPS link, or try the example or a photo below.';
  }

  if (!navigator.mediaDevices?.getUserMedia) {
    return 'This browser does not support live camera access. Try Safari, Chrome, or Firefox, or try the example or a photo below.';
  }

  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return 'Camera access was blocked. Allow camera permission in your browser settings and try again, or try the example or a photo below.';
  }

  if (name === 'NotFoundError' || name === 'DevicesNotFoundError' || name === 'OverconstrainedError') {
    return 'No camera was found on this device. You can still try First Sight with the example scene or one of your own photos below.';
  }

  if (name === 'NotReadableError' || name === 'TrackStartError' || name === 'AbortError') {
    return 'Your camera seems to be in use by another app. Close other camera or video apps and try again, or try a photo below.';
  }

  return 'Could not start the camera right now. Try again, or explore First Sight with the example scene or a photo below.';
}

async function openCameraStream(constraints: MediaStreamConstraints): Promise<MediaStream> {
  if (isInAppBrowser() && !navigator.mediaDevices?.getUserMedia) {
    throw new DOMException('In-app browser blocks camera access.', 'SecurityError');
  }
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error('Camera API unavailable.');
  }
  return navigator.mediaDevices.getUserMedia(constraints);
}

async function startCamera(preferredFacing: FacingMode = facingMode): Promise<void> {
  if (appState === 'starting-camera') return;

  const requestId = ++sourceRequestId;
  isSwitchingCamera = false;
  clearCapture();
  showNotice(null);
  stopCameraStream();
  sourceMode = 'none';
  setAppState('starting-camera', 'Requesting camera permission…', null);

  try {
    const stream = await openCameraStream({
      video: {
        facingMode: { ideal: preferredFacing },
        width: { ideal: 1280 },
        height: { ideal: 720 },
      },
      audio: false,
    });

    if (requestId !== sourceRequestId) {
      stopStreamTracks(stream);
      return;
    }

    activeStream = stream;
    const track = stream.getVideoTracks()[0];
    const actualFacing = track?.getSettings?.().facingMode;
    facingMode = actualFacing === 'user' || actualFacing === 'environment' ? actualFacing : preferredFacing;

    video.srcObject = stream;
    await video.play();

    if (requestId !== sourceRequestId) {
      stopStreamTracks(stream);
      if (activeStream === stream) {
        stopCameraStream();
      }
      return;
    }

    sourceMode = 'camera';
    setAppState('active');
    resizeRenderTargets();
    renderCurrentView();
    announce('Camera started.');
  } catch (error) {
    if (requestId !== sourceRequestId) return;
    console.error(error);
    stopCameraStream();
    sourceMode = 'none';
    const message = describeCameraError(error);
    setAppState('error', 'Camera unavailable', message);
    announce(message);
  }
}

async function switchCamera(): Promise<void> {
  if (isSwitchingCamera || sourceMode !== 'camera') return;

  const requestId = ++sourceRequestId;
  const previousFacing = facingMode;
  const nextFacing: FacingMode = previousFacing === 'environment' ? 'user' : 'environment';

  isSwitchingCamera = true;
  clearCapture();
  showNotice(null);
  updateSourceToolbar();
  stopCameraStream();

  try {
    const stream = await openCameraStream({
      video: {
        facingMode: { exact: nextFacing },
        width: { ideal: 1280 },
        height: { ideal: 720 },
      },
      audio: false,
    });

    if (requestId !== sourceRequestId) {
      stopStreamTracks(stream);
      return;
    }

    activeStream = stream;
    facingMode = nextFacing;
    video.srcObject = stream;
    await video.play();

    if (requestId !== sourceRequestId) {
      stopStreamTracks(stream);
      if (activeStream === stream) {
        stopCameraStream();
      }
      return;
    }

    resizeRenderTargets();
    renderCurrentView();
    announce(nextFacing === 'user' ? 'Switched to front camera.' : 'Switched to back camera.');
  } catch (error) {
    if (requestId !== sourceRequestId) return;
    const name = error instanceof DOMException || error instanceof Error ? error.name : '';
    if (name === 'OverconstrainedError' || name === 'NotFoundError' || name === 'DevicesNotFoundError') {
      try {
        const fallbackStream = await openCameraStream({
          video: {
            facingMode: { ideal: previousFacing },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
        if (requestId !== sourceRequestId) {
          stopStreamTracks(fallbackStream);
          return;
        }
        activeStream = fallbackStream;
        facingMode = previousFacing;
        video.srcObject = fallbackStream;
        await video.play();
        if (requestId !== sourceRequestId) {
          stopStreamTracks(fallbackStream);
          if (activeStream === fallbackStream) {
            stopCameraStream();
          }
          return;
        }
        resizeRenderTargets();
        renderCurrentView();
        showNotice('Only one camera was found on this device.');
        announce('Only one camera was found on this device.');
      } catch (restoreError) {
        if (requestId !== sourceRequestId) return;
        console.error(restoreError);
        stopCameraStream();
        sourceMode = 'none';
        setAppState('error', 'Camera unavailable', describeCameraError(restoreError));
      }
    } else {
      console.error(error);
      stopCameraStream();
      sourceMode = 'none';
      setAppState('error', 'Camera unavailable', describeCameraError(error));
    }
  } finally {
    if (requestId === sourceRequestId) {
      isSwitchingCamera = false;
      updateSourceToolbar();
    }
  }
}

function drawSourceImage(source: CanvasImageSource, width: number, height: number): void {
  const scale = Math.min(1, MAX_STATIC_EDGE / Math.max(width, height));
  const targetWidth = Math.max(1, Math.round(width * scale));
  const targetHeight = Math.max(1, Math.round(height * scale));
  photoSourceCanvas.width = targetWidth;
  photoSourceCanvas.height = targetHeight;
  const context = photoSourceCanvas.getContext('2d', { alpha: false });
  if (!context) throw new Error('2D canvas context unavailable.');
  context.drawImage(source, 0, 0, targetWidth, targetHeight);
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Could not load image.'));
    image.src = src;
  });
}

async function loadExamplePhoto(): Promise<void> {
  const requestId = ++sourceRequestId;

  try {
    const image = await loadHtmlImage(`${import.meta.env.BASE_URL}sample-scene.jpg`);
    if (requestId !== sourceRequestId) return;

    stopCameraStream();
    isSwitchingCamera = false;
    clearCapture();
    showNotice(null);
    drawSourceImage(image, image.naturalWidth, image.naturalHeight);
    sourceMode = 'example';
    setAppState('active');
    resizeRenderTargets();
    renderCurrentView();
    showNotice('Showing built-in example scene. Slide the age bar or switch to Compare.');
    announce('Example scene loaded.');
  } catch (error) {
    if (requestId !== sourceRequestId) return;
    console.error(error);
    isSwitchingCamera = false;
    if (sourceMode !== 'none') {
      showNotice('Could not load the example scene. Your current view is still active.');
      updateSourceToolbar();
    } else {
      setAppState(
        'error',
        'Example unavailable',
        'Could not load the example scene. Try choosing a photo from your device or starting the camera.',
      );
    }
  }
}

async function loadUserPhoto(file: File): Promise<void> {
  if (!file.type.startsWith('image/')) {
    showNotice('Please choose an image file (JPEG, PNG, WebP, or HEIC).');
    return;
  }

  const requestId = ++sourceRequestId;
  let objectUrl: string | null = null;
  let bitmap: ImageBitmap | null = null;
  let decodedImage: HTMLImageElement | null = null;

  try {
    if (typeof createImageBitmap === 'function') {
      try {
        bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      } catch {
        bitmap = await createImageBitmap(file);
      }
    } else {
      objectUrl = URL.createObjectURL(file);
      decodedImage = await loadHtmlImage(objectUrl);
    }

    if (requestId !== sourceRequestId) return;

    stopCameraStream();
    isSwitchingCamera = false;
    clearCapture();
    showNotice(null);
    if (bitmap) {
      drawSourceImage(bitmap, bitmap.width, bitmap.height);
    } else if (decodedImage) {
      drawSourceImage(decodedImage, decodedImage.naturalWidth, decodedImage.naturalHeight);
    }

    sourceMode = 'photo';
    setAppState('active');
    resizeRenderTargets();
    renderCurrentView();
    showNotice('Photo loaded locally on your device. Nothing was uploaded.');
    announce('Photo loaded locally.');
  } catch (error) {
    if (requestId !== sourceRequestId) return;
    console.error(error);
    isSwitchingCamera = false;
    if (sourceMode !== 'none') {
      const msg = 'Could not open that photo. Your current view is still active — try a different image.';
      showNotice(msg);
      announce(msg);
      updateSourceToolbar();
    } else {
      setAppState('idle', 'Point your camera at a face or room', null);
      const msg = 'Could not open that photo. Try a different image, use the example, or start the camera.';
      showNotice(msg);
      announce(msg);
    }
  } finally {
    if (bitmap) bitmap.close();
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }
}

function drawPreviewLabel(
  context: CanvasRenderingContext2D,
  label: string,
  width: number,
  tone: 'scientific' | 'simple',
): void {
  const fontSize = Math.max(14, Math.round(width * 0.019));
  context.font = `700 ${fontSize}px system-ui, sans-serif`;
  const textWidth = context.measureText(label).width;
  const paddingX = Math.max(14, Math.round(width * 0.018));
  const pillHeight = Math.max(36, Math.round(width * 0.048));
  const pillWidth = Math.ceil(textWidth + paddingX * 2);
  const x = 18;
  const y = 18;

  drawRoundedRect(context, x, y, pillWidth, pillHeight, pillHeight / 2);
  context.fillStyle = tone === 'scientific' ? 'rgba(79, 61, 138, 0.9)' : 'rgba(48, 29, 24, 0.86)';
  context.fill();
  context.fillStyle = '#fff7f0';
  context.textBaseline = 'middle';
  context.fillText(label, x + paddingX, y + pillHeight / 2 + 1);
  context.textBaseline = 'alphabetic';
}

function drawCaptureOverlay(context: CanvasRenderingContext2D, width: number, height: number): void {
  const padding = Math.max(20, Math.round(width * 0.028));
  const cardHeight = Math.max(118, Math.round(height * 0.165));
  const cardY = height - cardHeight - padding;
  const cardRadius = Math.max(18, Math.round(width * 0.024));
  const modeLabel =
    activeView === 'compare'
      ? `${VIEW_LABELS.scientific} vs. ${VIEW_LABELS.legacy}`
      : `${VIEW_LABELS[activeView === 'simple' ? 'legacy' : 'scientific']} · ${DISTANCE_LABELS[distanceMode]}`;

  const fade = context.createLinearGradient(0, cardY - padding * 2, 0, height);
  fade.addColorStop(0, 'rgba(0, 0, 0, 0)');
  fade.addColorStop(1, 'rgba(24, 12, 9, 0.62)');
  context.fillStyle = fade;
  context.fillRect(0, cardY - padding * 2, width, height - cardY + padding * 2);

  drawRoundedRect(context, padding, cardY, width - padding * 2, cardHeight, cardRadius);
  context.fillStyle = 'rgba(255, 247, 240, 0.94)';
  context.fill();

  const textX = padding * 1.45;
  const maxTextWidth = Math.max(80, width - padding * 2.9);
  context.fillStyle = '#8f4d36';
  context.font = `700 ${Math.max(13, Math.round(width * 0.017))}px system-ui, sans-serif`;
  context.fillText('FIRST SIGHT', textX, cardY + cardHeight * 0.3, maxTextWidth);

  context.fillStyle = '#301d18';
  context.font = `800 ${Math.max(18, Math.round(width * 0.03))}px system-ui, sans-serif`;
  context.fillText(`${formatAgeDays(ageDays)} · ${modeLabel}`, textX, cardY + cardHeight * 0.6, maxTextWidth);

  context.fillStyle = '#5e4036';
  context.font = `500 ${Math.max(12, Math.round(width * 0.015))}px system-ui, sans-serif`;
  context.fillText(
    'Approximate educational simulation — not medical advice',
    textX,
    cardY + cardHeight * 0.82,
    maxTextWidth,
  );
}

function drawSingleCapture(): boolean {
  const isSimple = activeView === 'simple';
  const sourceCanvas = isSimple ? previewCurrent : previewScientific;
  const context = captureCanvas.getContext('2d');
  if (!context || sourceCanvas.width === 0 || sourceCanvas.height === 0) return false;

  captureCanvas.width = sourceCanvas.width;
  captureCanvas.height = sourceCanvas.height;
  context.drawImage(sourceCanvas, 0, 0);
  drawPreviewLabel(
    context,
    isSimple ? VIEW_LABELS.legacy : VIEW_LABELS.scientific,
    captureCanvas.width,
    isSimple ? 'simple' : 'scientific',
  );
  drawCaptureOverlay(context, captureCanvas.width, captureCanvas.height);
  return true;
}

function drawCompareCapture(): boolean {
  const context = captureCanvas.getContext('2d');
  if (!context || previewScientific.width === 0 || previewCurrent.width === 0) return false;

  const gap = 20;
  const width = previewScientific.width + previewCurrent.width + gap;
  const height = Math.max(previewScientific.height, previewCurrent.height);
  captureCanvas.width = width;
  captureCanvas.height = height;

  context.fillStyle = '#1f1715';
  context.fillRect(0, 0, width, height);
  context.drawImage(previewScientific, 0, 0, previewScientific.width, height);
  context.drawImage(previewCurrent, previewScientific.width + gap, 0, previewCurrent.width, height);
  drawPreviewLabel(context, VIEW_LABELS.scientific, width, 'scientific');
  context.save();
  context.translate(previewScientific.width + gap, 0);
  drawPreviewLabel(context, VIEW_LABELS.legacy, width, 'simple');
  context.restore();
  drawCaptureOverlay(context, captureCanvas.width, captureCanvas.height);
  return true;
}

async function captureImage(): Promise<void> {
  if (captureButton.disabled) return;
  const didDraw = activeView === 'compare' ? drawCompareCapture() : drawSingleCapture();
  if (!didDraw) return;

  latestCapture = await new Promise<Blob | null>((resolve) => captureCanvas.toBlob(resolve, 'image/png', 0.95));
  if (latestCapture) {
    setAppState('captured');
    showNotice('Snapshot ready — tap Share to send or download it.');
    announce('Snapshot ready to share or download.');
  }
}

async function shareImage(): Promise<void> {
  if (!latestCapture) return;
  const viewSlug = activeView === 'compare' ? 'compare' : activeView === 'simple' ? 'simple' : 'research-based';
  const ageLabel = formatAgeDays(ageDays);
  const file = new File(
    [latestCapture],
    `first-sight-${formatAgeSlug(ageDays)}-${viewSlug}-${distanceMode}.png`,
    { type: 'image/png' },
  );

  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({
        title: 'First Sight',
        text: `Approximate baby-vision simulation at ${ageLabel}.`,
        files: [file],
      });
      return;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
    }
  }

  const url = URL.createObjectURL(latestCapture);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.click();
  URL.revokeObjectURL(url);
  showNotice('Saved snapshot to your downloads.');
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
    const link = document.createElement('a');
    link.href = item.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = item.title;

    const note = document.createElement('span');
    note.textContent = item.usedFor;
    li.append(link, note);
    scienceReferencesList.append(li);
  }
}

function configureStepButton(button: HTMLButtonElement, id: string, symbol: string): void {
  button.id = id;
  button.type = 'button';
  button.className = 'age-step-button';
  const icon = document.createElement('span');
  icon.setAttribute('aria-hidden', 'true');
  icon.textContent = symbol;
  button.append(icon);
}

function applyAgeStep(direction: -1 | 1): boolean {
  const nextDays = stepAgeDays(ageDays, direction, ageStepId);
  if (nextDays === ageDays) return false;
  ageDays = nextDays;
  clearCapture();
  updateSimulation();
  return direction < 0 ? ageDays > 0 : ageDays < MAX_AGE_DAYS;
}

configureStepButton(ageMinusButton, 'ageMinusButton', '−');
configureStepButton(agePlusButton, 'agePlusButton', '+');
presetRow.append(ageMinusButton);

for (const preset of AGE_PRESET_MONTHS) {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.preset = String(preset);
  button.textContent = `${preset}m`;
  button.setAttribute('aria-label', preset === 0 ? 'Newborn' : `${preset} months`);
  button.setAttribute('aria-pressed', String(preset === 0));
  button.addEventListener('click', () => {
    ageDays = monthsToDays(preset);
    clearCapture();
    updateSimulation();
    announce(formatAgeDays(ageDays));
  });
  presetButtons.set(preset, button);
  presetRow.append(button);
}

presetRow.append(agePlusButton);
ageStepSelect.value = ageStepId;

const minusHold = bindHoldRepeat(ageMinusButton, {
  onStep: () => applyAgeStep(-1),
  onEnd: () => announce(formatAgeDays(ageDays)),
});
const plusHold = bindHoldRepeat(agePlusButton, {
  onStep: () => applyAgeStep(1),
  onEnd: () => announce(formatAgeDays(ageDays)),
});

ageStepSelect.addEventListener('change', () => {
  if (!isAgeStepId(ageStepSelect.value)) return;
  ageStepId = ageStepSelect.value;
  saveAgeStepId(ageStepId);
  updateStepButtons();
  announce(`Age step set to ${getAgeStepOption(ageStepId).label}.`);
});

startCameraButton.addEventListener('click', () => void startCamera('environment'));
useCameraButton.addEventListener('click', () => void startCamera('environment'));
switchCameraButton.addEventListener('click', () => void switchCamera());
tryExampleButton.addEventListener('click', () => void loadExamplePhoto());
toolbarExampleButton.addEventListener('click', () => void loadExamplePhoto());
choosePhotoButton.addEventListener('click', () => photoInput.click());
toolbarPhotoButton.addEventListener('click', () => photoInput.click());
photoInput.addEventListener('change', () => {
  const file = photoInput.files?.[0];
  photoInput.value = '';
  if (file) {
    void loadUserPhoto(file);
  }
});

ageSlider.addEventListener('input', () => {
  ageDays = normalizeSliderDays(Number(ageSlider.value));
  clearCapture();
  updateSimulation();
});
captureButton.addEventListener('click', () => void captureImage());
shareButton.addEventListener('click', () => void shareImage());
scientificViewButton.addEventListener('click', () => setActiveView('scientific'));
simpleViewButton.addEventListener('click', () => setActiveView('simple'));
compareModeButton.addEventListener('click', () => setActiveView('compare'));
distanceModeSelect.addEventListener('change', () => {
  distanceMode = distanceModeSelect.value as DistanceMode;
  clearCapture();
  updateSimulation();
});

window.addEventListener('resize', () => {
  resizeRenderTargets();
  if (sourceMode !== 'none') {
    renderCurrentView();
  }
});

window.addEventListener('pagehide', () => {
  minusHold.cancel();
  plusHold.cancel();
  sourceRequestId += 1;
  cancelAnimationFrame(animationFrame);
  stopCameraStream();
});

populateScienceSection();
updateSimulation();
setAppState('idle', 'Point your camera at a face or room', null);
resizeRenderTargets();
animationFrame = requestAnimationFrame(renderFrame);
