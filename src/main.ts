import './styles.css';
import { cssFilterForAge, currentStage, formatAge } from './visionModel';

const video = document.querySelector<HTMLVideoElement>('#camera')!;
const canvas = document.querySelector<HTMLCanvasElement>('#captureCanvas')!;
const startCameraButton = document.querySelector<HTMLButtonElement>('#startCamera')!;
const cameraEmpty = document.querySelector<HTMLDivElement>('#cameraEmpty')!;
const ageSlider = document.querySelector<HTMLInputElement>('#ageSlider')!;
const ageOutput = document.querySelector<HTMLOutputElement>('#ageOutput')!;
const stageTitle = document.querySelector<HTMLHeadingElement>('#stageTitle')!;
const stageFact = document.querySelector<HTMLParagraphElement>('#stageFact')!;
const captureButton = document.querySelector<HTMLButtonElement>('#captureButton')!;
const shareButton = document.querySelector<HTMLButtonElement>('#shareButton')!;
const presetRow = document.querySelector<HTMLDivElement>('#presetRow')!;

let latestCapture: Blob | null = null;

function updateSimulation(): void {
  const age = Number(ageSlider.value);
  video.style.filter = cssFilterForAge(age);
  ageOutput.value = formatAge(age);

  const stage = currentStage(age);
  stageTitle.textContent = stage.title;
  stageFact.textContent = stage.fact;
}

async function startCamera(): Promise<void> {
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
  cameraEmpty.classList.add('hidden');
  captureButton.disabled = false;
}

function drawFilteredCapture(): void {
  const context = canvas.getContext('2d');
  if (!context || video.videoWidth === 0 || video.videoHeight === 0) return;

  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  context.filter = video.style.filter;
  context.drawImage(video, 0, 0, canvas.width, canvas.height);

  context.filter = 'none';
  context.fillStyle = 'rgba(34, 20, 16, 0.58)';
  context.fillRect(0, canvas.height - 92, canvas.width, 92);
  context.fillStyle = '#fff7f0';
  context.font = `${Math.max(24, Math.round(canvas.width * 0.032))}px system-ui, sans-serif`;
  context.fillText(`Pro Baby Eyes · ${ageOutput.value}`, 28, canvas.height - 52);
  context.font = `${Math.max(16, Math.round(canvas.width * 0.018))}px system-ui, sans-serif`;
  context.fillText('Approximate educational simulation — not medical advice', 28, canvas.height - 24);
}

async function captureImage(): Promise<void> {
  drawFilteredCapture();
  latestCapture = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png', 0.95));
  shareButton.disabled = !latestCapture;
}

async function shareImage(): Promise<void> {
  if (!latestCapture) return;
  const file = new File([latestCapture], `pro-baby-eyes-${ageSlider.value}-months.png`, { type: 'image/png' });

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
    updateSimulation();
  });
  presetRow.append(button);
}

startCameraButton.addEventListener('click', () => void startCamera().catch((error) => {
  cameraEmpty.querySelector('span')!.textContent = 'Camera permission failed. Try HTTPS or localhost.';
  console.error(error);
}));
ageSlider.addEventListener('input', updateSimulation);
captureButton.addEventListener('click', () => void captureImage());
shareButton.addEventListener('click', () => void shareImage());

updateSimulation();
