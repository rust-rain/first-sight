import './styles.css';

type FilterPoint = {
  month: number;
  blur: number;
  contrast: number;
  gray: number;
  saturation: number;
  alpha: number;
};

type Stage = {
  min: number;
  max: number;
  title: string;
  fact: string;
};

const filterPoints: FilterPoint[] = [
  { month: 0, blur: 4, contrast: 0.3, gray: 0.7, saturation: 0.2, alpha: 0.9 },
  { month: 3, blur: 2, contrast: 0.6, gray: 0.2, saturation: 0.7, alpha: 0.7 },
  { month: 6, blur: 1, contrast: 0.8, gray: 0, saturation: 0.9, alpha: 0.4 },
  { month: 12, blur: 0, contrast: 1, gray: 0, saturation: 1, alpha: 0 },
];

const stages: Stage[] = [
  {
    min: 0,
    max: 1.5,
    title: 'Newborn vision',
    fact: 'Newborns see low detail, are sensitive to light, and are most engaged by close, high-contrast faces and shapes.',
  },
  {
    min: 1.5,
    max: 3.5,
    title: 'Learning to focus and track',
    fact: 'In the first months, focus, eye teaming, and tracking improve rapidly while contrast and color are still developing.',
  },
  {
    min: 3.5,
    max: 6.5,
    title: 'Color and depth come online',
    fact: 'Around 3–5 months, stereopsis begins to appear; by about 5–6 months, color vision is much stronger.',
  },
  {
    min: 6.5,
    max: 8.5,
    title: 'Recognizing and reaching',
    fact: 'Vision supports reaching, recognition, and visual memory more effectively as acuity and contrast sensitivity keep improving.',
  },
  {
    min: 8.5,
    max: 12.1,
    title: 'Almost toddler eyes',
    fact: 'By 9–12 months, babies judge distance and grasp objects much better, though vision is still not fully adult-like.',
  },
];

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

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function filterForAge(age: number): string {
  let left = filterPoints[0];
  let right = filterPoints[filterPoints.length - 1];

  for (let i = 0; i < filterPoints.length - 1; i += 1) {
    const current = filterPoints[i];
    const next = filterPoints[i + 1];
    if (age >= current.month && age <= next.month) {
      left = current;
      right = next;
      break;
    }
  }

  const span = right.month - left.month || 1;
  const t = Math.min(1, Math.max(0, (age - left.month) / span));
  const blur = lerp(left.blur, right.blur, t);
  const contrast = lerp(left.contrast, right.contrast, t);
  const gray = lerp(left.gray, right.gray, t);
  const saturation = lerp(left.saturation, right.saturation, t);

  return `blur(${blur.toFixed(2)}px) contrast(${contrast.toFixed(2)}) grayscale(${gray.toFixed(2)}) saturate(${saturation.toFixed(2)})`;
}

function currentStage(age: number): Stage {
  return stages.find((stage) => age >= stage.min && age < stage.max) ?? stages[stages.length - 1];
}

function updateSimulation(): void {
  const age = Number(ageSlider.value);
  video.style.filter = filterForAge(age);
  ageOutput.value = `${age.toFixed(age % 1 === 0 ? 0 : 1)} months`;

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
