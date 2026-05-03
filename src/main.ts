import './styles.css';
import { cssFilterForAge, currentStage, formatAge } from './visionModel';

type AppState = 'idle' | 'starting-camera' | 'camera-running' | 'error' | 'captured';
type ViewMode = 'baby' | 'adult';

const video = document.querySelector<HTMLVideoElement>('#camera')!;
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
const babyViewButton = document.querySelector<HTMLButtonElement>('#babyViewButton')!;
const adultViewButton = document.querySelector<HTMLButtonElement>('#adultViewButton')!;
const modeNote = document.querySelector<HTMLParagraphElement>('#modeNote')!;

let latestCapture: Blob | null = null;
let appState: AppState = 'idle';
let viewMode: ViewMode = 'baby';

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

function filterForCurrentView(age: number): string {
  return viewMode === 'baby' ? cssFilterForAge(age) : 'none';
}

function updateViewModeUi(): void {
  babyViewButton.setAttribute('aria-pressed', String(viewMode === 'baby'));
  adultViewButton.setAttribute('aria-pressed', String(viewMode === 'adult'));
  modeNote.textContent = viewMode === 'baby'
    ? 'Baby view applies the age-based approximation to the live camera.'
    : 'Adult comparison temporarily removes the filter while keeping the selected baby age.';
}

function updateSimulation(): void {
  const age = Number(ageSlider.value);
  video.style.filter = filterForCurrentView(age);
  ageOutput.value = formatAge(age);

  const stage = currentStage(age);
  stageTitle.textContent = stage.title;
  stageFact.textContent = stage.fact;
  updateViewModeUi();
}

function setViewMode(nextMode: ViewMode): void {
  viewMode = nextMode;
  clearCapture();
  updateSimulation();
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

function drawFilteredCapture(): boolean {
  const context = canvas.getContext('2d');
  if (!context || video.videoWidth === 0 || video.videoHeight === 0) return false;

  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  context.filter = video.style.filter;
  context.drawImage(video, 0, 0, canvas.width, canvas.height);

  context.filter = 'none';
  context.fillStyle = 'rgba(34, 20, 16, 0.58)';
  context.fillRect(0, canvas.height - 92, canvas.width, 92);
  context.fillStyle = '#fff7f0';
  context.font = `${Math.max(24, Math.round(canvas.width * 0.032))}px system-ui, sans-serif`;
  const modeLabel = viewMode === 'baby' ? 'baby view' : 'adult comparison';
  context.fillText(`Pro Baby Eyes · ${ageOutput.value} · ${modeLabel}`, 28, canvas.height - 52);
  context.font = `${Math.max(16, Math.round(canvas.width * 0.018))}px system-ui, sans-serif`;
  context.fillText('Approximate educational simulation — not medical advice', 28, canvas.height - 24);
  return true;
}

async function captureImage(): Promise<void> {
  if (captureButton.disabled || !drawFilteredCapture()) return;
  latestCapture = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png', 0.95));
  setAppState(latestCapture ? 'captured' : 'camera-running');
}

async function shareImage(): Promise<void> {
  if (!latestCapture) return;
  const file = new File([latestCapture], `pro-baby-eyes-${ageSlider.value}-months-${viewMode}.png`, { type: 'image/png' });

  if (navigator.canShare?.({ files: [file] })) {
    await navigator.share({
      title: 'Pro Baby Eyes',
      text: `An approximate baby-vision simulation at ${ageOutput.value}.`,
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
babyViewButton.addEventListener('click', () => setViewMode('baby'));
adultViewButton.addEventListener('click', () => setViewMode('adult'));

updateSimulation();
setAppState('idle', 'Camera preview');
