import { DrawingStroke, Point, Layer } from '../types';

export interface RenderCanvasOptions {
  ctx: CanvasRenderingContext2D;
  strokes: DrawingStroke[] | { [layerId: string]: DrawingStroke[] };
  width: number;
  height: number;
  referenceWidth: number;
  referenceHeight: number;
  currentStroke?: DrawingStroke | null;
  onionSkinStrokes?: DrawingStroke[] | { [layerId: string]: DrawingStroke[] };
  layers?: Layer[];
}

export function drawArrowHead(
  ctx: CanvasRenderingContext2D,
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  headLength: number = 18
) {
  const angle = Math.atan2(toY - fromY, toX - fromX);
  ctx.beginPath();
  ctx.moveTo(toX, toY);
  ctx.lineTo(
    toX - headLength * Math.cos(angle - Math.PI / 6),
    toY - headLength * Math.sin(angle - Math.PI / 6)
  );
  ctx.lineTo(
    toX - headLength * Math.cos(angle + Math.PI / 6),
    toY - headLength * Math.sin(angle + Math.PI / 6)
  );
  ctx.closePath();
  ctx.fillStyle = ctx.strokeStyle;
  ctx.fill();
}

export function renderStroke(
  ctx: CanvasRenderingContext2D,
  stroke: DrawingStroke,
  scaleX: number,
  scaleY: number,
  scaleFactor: number
) {
  if (stroke.points.length === 0) return;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const scaledWidth = Math.max(1, stroke.width * scaleFactor);
  ctx.lineWidth = scaledWidth;
  ctx.strokeStyle = stroke.color;
  ctx.fillStyle = stroke.color;

  if (stroke.tool === 'highlighter') {
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = Math.max(10, scaledWidth * 3);
  } else {
    ctx.globalAlpha = stroke.opacity ?? 1.0;
  }

  const p0 = stroke.points[0];
  const startX = p0.x * scaleX;
  const startY = p0.y * scaleY;

  switch (stroke.tool) {
    case 'pen': {
      if (stroke.points.length === 1) {
        const press = stroke.pressureEnabled && stroke.points[0].pressure ? stroke.points[0].pressure * 1.5 : 1;
        ctx.beginPath();
        ctx.arc(startX, startY, Math.max(1, (scaledWidth * press) / 2), 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      // If pressure is enabled: dynamic stroke width depending on pressure
      if (stroke.pressureEnabled) {
        for (let i = 0; i < stroke.points.length - 1; i++) {
          const p1 = stroke.points[i];
          const p2 = stroke.points[i + 1];
          const pr1 = p1.pressure !== undefined && p1.pressure > 0 ? p1.pressure : 0.5;
          const pr2 = p2.pressure !== undefined && p2.pressure > 0 ? p2.pressure : 0.5;
          const avgPr = (pr1 + pr2) / 2;
          const segWidth = Math.max(1, scaledWidth * (0.2 + avgPr * 1.6));

          ctx.beginPath();
          ctx.lineWidth = segWidth;
          ctx.moveTo(p1.x * scaleX, p1.y * scaleY);
          ctx.lineTo(p2.x * scaleX, p2.y * scaleY);
          ctx.stroke();
        }
        break;
      }

      // If pressure is NOT enabled: SAME STROKE WIDTH PEN (constant uniform stroke width)
      ctx.lineWidth = scaledWidth;
      ctx.beginPath();
      ctx.moveTo(startX, startY);

      for (let i = 1; i < stroke.points.length - 1; i++) {
        const xc = ((stroke.points[i].x + stroke.points[i + 1].x) / 2) * scaleX;
        const yc = ((stroke.points[i].y + stroke.points[i + 1].y) / 2) * scaleY;
        const curX = stroke.points[i].x * scaleX;
        const curY = stroke.points[i].y * scaleY;
        ctx.quadraticCurveTo(curX, curY, xc, yc);
      }

      const lastPoint = stroke.points[stroke.points.length - 1];
      ctx.lineTo(lastPoint.x * scaleX, lastPoint.y * scaleY);
      ctx.stroke();
      break;
    }

    case 'highlighter': {
      if (stroke.points.length === 1) {
        ctx.beginPath();
        ctx.arc(startX, startY, scaledWidth / 2, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      ctx.beginPath();
      ctx.moveTo(startX, startY);

      for (let i = 1; i < stroke.points.length - 1; i++) {
        const xc = ((stroke.points[i].x + stroke.points[i + 1].x) / 2) * scaleX;
        const yc = ((stroke.points[i].y + stroke.points[i + 1].y) / 2) * scaleY;
        const curX = stroke.points[i].x * scaleX;
        const curY = stroke.points[i].y * scaleY;
        ctx.quadraticCurveTo(curX, curY, xc, yc);
      }

      const lastPoint = stroke.points[stroke.points.length - 1];
      ctx.lineTo(lastPoint.x * scaleX, lastPoint.y * scaleY);
      ctx.stroke();
      break;
    }

    case 'line': {
      const pEnd = stroke.points[stroke.points.length - 1];
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(pEnd.x * scaleX, pEnd.y * scaleY);
      ctx.stroke();
      break;
    }

    case 'arrow': {
      const pEnd = stroke.points[stroke.points.length - 1];
      const endX = pEnd.x * scaleX;
      const endY = pEnd.y * scaleY;

      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(endX, endY);
      ctx.stroke();

      drawArrowHead(ctx, startX, startY, endX, endY, Math.max(14, scaledWidth * 3.5));
      break;
    }

    case 'rect': {
      const pEnd = stroke.points[stroke.points.length - 1];
      const endX = pEnd.x * scaleX;
      const endY = pEnd.y * scaleY;
      const w = endX - startX;
      const h = endY - startY;

      ctx.beginPath();
      ctx.strokeRect(startX, startY, w, h);
      break;
    }

    case 'circle': {
      const pEnd = stroke.points[stroke.points.length - 1];
      const endX = pEnd.x * scaleX;
      const endY = pEnd.y * scaleY;
      const radiusX = Math.abs(endX - startX) / 2;
      const radiusY = Math.abs(endY - startY) / 2;
      const centerX = Math.min(startX, endX) + radiusX;
      const centerY = Math.min(startY, endY) + radiusY;

      ctx.beginPath();
      ctx.ellipse(centerX, centerY, radiusX, radiusY, 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    case 'text': {
      if (!stroke.text) break;
      const fontSize = Math.max(12, (stroke.fontSize || 18) * scaleFactor);
      ctx.font = `600 ${fontSize}px ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;

      const textMetrics = ctx.measureText(stroke.text);
      const paddingX = 8 * scaleFactor;
      const paddingY = 4 * scaleFactor;
      const textWidth = textMetrics.width;
      const textHeight = fontSize;

      // Draw high-contrast backdrop chip for video legibility
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.lineWidth = 1 * scaleFactor;

      ctx.beginPath();
      ctx.roundRect(
        startX - paddingX,
        startY - textHeight - paddingY,
        textWidth + paddingX * 2,
        textHeight + paddingY * 2.5,
        4 * scaleFactor
      );
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = stroke.color;
      ctx.fillText(stroke.text, startX, startY);
      break;
    }

    case 'eraser': {
      // Eraser in canvas overlay typically cleared strokes or masks
      break;
    }
  }

  ctx.restore();
}

export function renderFrameToCanvas(
  ctx: CanvasRenderingContext2D,
  frameStrokes: DrawingStroke[] | { [layerId: string]: DrawingStroke[] },
  layers?: Layer[],
  scaleX: number = 1,
  scaleY: number = 1,
  scaleFactor: number = 1
): void {
  if (Array.isArray(frameStrokes)) {
    for (const stroke of frameStrokes) {
      renderStroke(ctx, stroke, scaleX, scaleY, scaleFactor);
    }
    return;
  }

  const sortedLayers = layers
    ? [...layers].sort((a, b) => a.order - b.order)
    : Object.keys(frameStrokes).map((id, idx) => ({
        id,
        name: `Layer ${idx + 1}`,
        visible: true,
        locked: false,
        opacity: 1,
        order: idx,
      }));

  for (const layer of sortedLayers) {
    if (!layer.visible) continue;
    const layerStrokes = frameStrokes[layer.id] ?? [];
    ctx.save();
    ctx.globalAlpha = layer.opacity;
    for (const stroke of layerStrokes) {
      renderStroke(ctx, stroke, scaleX, scaleY, scaleFactor);
    }
    ctx.restore();
  }
}

export function renderAllStrokes(options: RenderCanvasOptions) {
  const {
    ctx,
    strokes,
    width,
    height,
    referenceWidth,
    referenceHeight,
    currentStroke,
    onionSkinStrokes,
    layers,
  } = options;

  ctx.clearRect(0, 0, width, height);

  const scaleX = referenceWidth > 0 ? width / referenceWidth : 1;
  const scaleY = referenceHeight > 0 ? height / referenceHeight : 1;
  const scaleFactor = (scaleX + scaleY) / 2;

  // Onion skin rendering for ALL visible layers
  if (onionSkinStrokes) {
    if (Array.isArray(onionSkinStrokes)) {
      if (onionSkinStrokes.length > 0) {
        ctx.save();
        ctx.globalAlpha = 0.28;
        for (const stroke of onionSkinStrokes) {
          const onionStroke: DrawingStroke = {
            ...stroke,
            color: '#38bdf8',
            opacity: 0.35,
          };
          renderStroke(ctx, onionStroke, scaleX, scaleY, scaleFactor);
        }
        ctx.restore();
      }
    } else {
      const sortedLayers = layers ? [...layers].sort((a, b) => a.order - b.order) : [];
      for (const layer of sortedLayers) {
        if (!layer.visible) continue;
        const prevStrokes = onionSkinStrokes[layer.id] ?? [];
        ctx.save();
        ctx.globalAlpha = 0.3 * layer.opacity;
        for (const stroke of prevStrokes) {
          renderStroke(ctx, { ...stroke, color: '#38bdf8' }, scaleX, scaleY, scaleFactor);
        }
        ctx.restore();
      }
    }
  }

  // Render committed strokes with layers
  renderFrameToCanvas(ctx, strokes, layers, scaleX, scaleY, scaleFactor);

  if (currentStroke) {
    renderStroke(ctx, currentStroke, scaleX, scaleY, scaleFactor);
  }
}

/**
 * High resolution PNG exporter matching exact video specifications
 */
export async function generateHighResPNG(params: {
  videoId: string;
  strokes: DrawingStroke[] | { [layerId: string]: DrawingStroke[] };
  layers?: Layer[];
  referenceWidth: number;
  referenceHeight: number;
  targetWidth: number;
  targetHeight: number;
  includeVideoBackground: boolean;
  backgroundColor?: string;
}): Promise<{ dataUrl: string; blob: Blob }> {
  const {
    videoId,
    strokes,
    layers,
    referenceWidth,
    referenceHeight,
    targetWidth,
    targetHeight,
    includeVideoBackground,
    backgroundColor = 'transparent',
  } = params;

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  if (!ctx) {
    throw new Error('Could not initialize canvas context');
  }

  // Draw background if requested
  if (includeVideoBackground) {
    let imageLoaded = false;
    const thumbnailUrls = [
      `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`,
      `https://img.youtube.com/vi/${videoId}/sddefault.jpg`,
      `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
    ];

    for (const url of thumbnailUrls) {
      try {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject();
          img.src = url;
        });

        // Ensure maxres isn't a 120x90 placeholder error image
        if (img.naturalWidth > 120) {
          ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
          imageLoaded = true;
          break;
        }
      } catch {
        // Try fallback url
      }
    }

    if (!imageLoaded) {
      // Fallback dark gradient backdrop if image fails CORS
      ctx.fillStyle = '#151514';
      ctx.fillRect(0, 0, targetWidth, targetHeight);
    }
  } else if (backgroundColor !== 'transparent') {
    ctx.fillStyle = backgroundColor;
    ctx.fillRect(0, 0, targetWidth, targetHeight);
  }

  // Render all strokes scaled to high resolution target
  const scaleX = referenceWidth > 0 ? targetWidth / referenceWidth : 1;
  const scaleY = referenceHeight > 0 ? targetHeight / referenceHeight : 1;
  const scaleFactor = (scaleX + scaleY) / 2;

  renderFrameToCanvas(ctx, strokes, layers, scaleX, scaleY, scaleFactor);

  const dataUrl = canvas.toDataURL('image/png');
  const blob = await new Promise<Blob>((resolve) => {
    canvas.toBlob((b) => {
      resolve(b || new Blob([], { type: 'image/png' }));
    }, 'image/png');
  });

  return { dataUrl, blob };
}

/**
 * Generate a multi-frame Storyboard Contact Sheet (Grid Layout) of all keyframes
 */
export async function generateStoryboardSheet(params: {
  videoId: string;
  title?: string;
  videoTitle?: string;
  frames: { name: string; timestamp: number; formattedTime: string; strokes: DrawingStroke[] | { [layerId: string]: DrawingStroke[] } }[];
  layers?: Layer[];
  referenceWidth: number;
  referenceHeight: number;
  includeVideoBackground: boolean;
}): Promise<{ dataUrl: string; blob: Blob }> {
  const { videoId, title, videoTitle, frames, layers, referenceWidth, referenceHeight, includeVideoBackground } =
    params;

  const count = frames.length;
  const cols = count <= 2 ? count : count <= 6 ? 2 : 3;
  const rows = Math.ceil(count / cols);

  const cardWidth = 960;
  const cardHeight = 540;
  const gap = 32;
  const headerHeight = 120;
  const footerHeight = 40;
  const padding = 48;

  const totalWidth = padding * 2 + cols * cardWidth + (cols - 1) * gap;
  const totalHeight = padding * 2 + headerHeight + rows * (cardHeight + 48) + (rows - 1) * gap + footerHeight;

  const canvas = document.createElement('canvas');
  canvas.width = totalWidth;
  canvas.height = totalHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Failed to create storyboard canvas');

  // Background
  ctx.fillStyle = '#151514';
  ctx.fillRect(0, 0, totalWidth, totalHeight);

  // Header Title - matches current saved document name or 'Untitled Storyboard'
  const displayTitle = title || 'Untitled Storyboard';
  ctx.fillStyle = '#F5F5F4';
  ctx.font = 'bold 36px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText(displayTitle, padding, padding + 40);

  ctx.fillStyle = '#A8A49F';
  ctx.font = '500 18px ui-sans-serif, system-ui, sans-serif';
  const subtitle = videoTitle && videoTitle !== displayTitle
    ? `${count} Keyframe Canvases · Source: ${videoTitle}`
    : `${count} Keyframe Canvases · Rikapi Storyboard`;
  ctx.fillText(subtitle, padding, padding + 75);

  // Pre-load thumbnail if requested
  let bgImg: HTMLImageElement | null = null;
  if (includeVideoBackground) {
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject();
        img.src = `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;
      });
      if (img.naturalWidth > 120) bgImg = img;
    } catch {
      // Fallback
    }
  }

  // Draw each frame
  for (let i = 0; i < count; i++) {
    const frame = frames[i];
    const c = i % cols;
    const r = Math.floor(i / cols);

    const x = padding + c * (cardWidth + gap);
    const y = padding + headerHeight + r * (cardHeight + 48 + gap);

    // Frame Card Title & Timestamp (use app pink #D1A4A3 instead of magenta red #f43f5e)
    ctx.fillStyle = '#D1A4A3';
    ctx.font = 'bold 18px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(`${frame.name}`, x, y + 20);

    ctx.fillStyle = '#A8A49F';
    ctx.font = '600 16px ui-monospace, monospace';
    ctx.fillText(`⏱ ${frame.formattedTime}`, x + cardWidth - 110, y + 20);

    // Frame canvas box
    const boxY = y + 32;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, boxY, cardWidth, cardHeight, 12);
    ctx.clip();

    // Backdrop
    if (bgImg) {
      ctx.drawImage(bgImg, x, boxY, cardWidth, cardHeight);
    } else {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x, boxY, cardWidth, cardHeight);
    }

    // Render strokes for this frame
    const scaleX = referenceWidth > 0 ? cardWidth / referenceWidth : 1;
    const scaleY = referenceHeight > 0 ? cardHeight / referenceHeight : 1;
    const scaleFactor = (scaleX + scaleY) / 2;

    ctx.translate(x, boxY);
    renderFrameToCanvas(ctx, frame.strokes, layers, scaleX, scaleY, scaleFactor);
    ctx.restore();

    // Border around card
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, boxY, cardWidth, cardHeight, 12);
    ctx.stroke();
  }

  const dataUrl = canvas.toDataURL('image/png');
  const blob = await new Promise<Blob>((resolve) => {
    canvas.toBlob((b) => resolve(b || new Blob([], { type: 'image/png' })), 'image/png');
  });

  return { dataUrl, blob };
}

/**
 * Generate a numbered PNG Sequence packaged inside a ZIP file
 * (Ready for Premiere Pro / After Effects / DaVinci Resolve / Blender Image Sequence import)
 */
export async function generatePNGSequenceZip(params: {
  videoId: string;
  videoTitle: string;
  frames: { name: string; timestamp: number; formattedTime: string; strokes: DrawingStroke[] | { [layerId: string]: DrawingStroke[] } }[];
  layers?: Layer[];
  referenceWidth: number;
  referenceHeight: number;
  targetWidth: number;
  targetHeight: number;
  includeVideoBackground: boolean;
  backgroundColor: string;
  holdMode: 'keyframe_numbered' | 'expanded_fps';
  fps?: number;
  onProgress?: (msg: string) => void;
}): Promise<{ blob: Blob; filename: string; totalFiles: number }> {
  const {
    videoId,
    videoTitle,
    frames,
    layers,
    referenceWidth,
    referenceHeight,
    targetWidth,
    targetHeight,
    includeVideoBackground,
    backgroundColor,
    holdMode,
    fps = 24,
    onProgress,
  } = params;

  // Dynamically import JSZip
  const JSZip = (await import('jszip')).default;
  const zip = new JSZip();

  const safeTitle = (videoTitle || 'sequence')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 24);

  // Pre-render each unique frame canvas
  const renderedCache: { [key: number]: Blob } = {};

  for (let i = 0; i < frames.length; i++) {
    if (onProgress) {
      onProgress(`Rendering canvas ${i + 1} of ${frames.length} for PNG sequence...`);
    }

    const frame = frames[i];
    const res = await generateHighResPNG({
      videoId,
      strokes: frame.strokes,
      layers,
      referenceWidth,
      referenceHeight,
      targetWidth,
      targetHeight,
      includeVideoBackground,
      backgroundColor,
    });

    renderedCache[i] = res.blob;
  }

  let totalFiles = 0;

  if (holdMode === 'keyframe_numbered') {
    // Numbered 1 per keyframe: frame_0001.png, frame_0002.png, ...
    for (let i = 0; i < frames.length; i++) {
      const frameNum = String(i + 1).padStart(4, '0');
      const filename = `${safeTitle}_seq_${frameNum}.png`;
      zip.file(filename, renderedCache[i]);
      totalFiles++;
    }
  } else {
    // Expanded FPS timeline sequence (e.g. holds each frame according to duration)
    // If frames have timestamps, expand frames to match video timing at FPS
    const sorted = [...frames].sort((a, b) => a.timestamp - b.timestamp);
    let currentFrameIdx = 0;
    const maxTime = Math.max(...sorted.map((f) => f.timestamp)) + 2; // +2s hold on last
    const totalVideoFrames = Math.max(frames.length, Math.min(fps * 30, Math.ceil(maxTime * fps))); // cap at 30s to avoid enormous zip

    for (let f = 0; f < totalVideoFrames; f++) {
      const timeInSec = f / fps;
      // find frame that corresponds to this time
      for (let j = sorted.length - 1; j >= 0; j--) {
        if (timeInSec >= sorted[j].timestamp) {
          currentFrameIdx = j;
          break;
        }
      }

      const frameNum = String(f + 1).padStart(5, '0');
      const filename = `${safeTitle}_seq_${frameNum}.png`;
      zip.file(filename, renderedCache[currentFrameIdx]);
      totalFiles++;
    }
  }

  // Include a README for video editors
  zip.file(
    'HOW_TO_IMPORT.txt',
    `VidSketch PNG Sequence Export\n===============================\nResolution: ${targetWidth}x${targetHeight}\nTotal Frames: ${totalFiles}\nHold Mode: ${holdMode}\n\nImport Instructions:\n- Premiere Pro: File > Import > Click '${safeTitle}_seq_0001.png' > Check 'Image Sequence' checkbox.\n- After Effects: File > Import > Select first file > Check 'PNG Sequence'.\n- DaVinci Resolve: Media Storage > Drag sequence folder into Media Pool.\n- Blender: Video Sequencer > Add > Image/Sequence.\n`
  );

  if (onProgress) onProgress('Compiling PNG Sequence ZIP archive...');
  const blob = await zip.generateAsync({ type: 'blob' });
  const filename = `png_sequence_${safeTitle}_${targetWidth}x${targetHeight}.zip`;

  return { blob, filename, totalFiles };
}

/**
 * Generate MP4 / WebM video animating through canvas keyframes
 */
export async function generateMP4Video(params: {
  videoId: string;
  videoTitle: string;
  frames: { name: string; timestamp: number; formattedTime: string; strokes: DrawingStroke[] | { [layerId: string]: DrawingStroke[] } }[];
  layers?: Layer[];
  referenceWidth: number;
  referenceHeight: number;
  targetWidth: number;
  targetHeight: number;
  includeVideoBackground: boolean;
  backgroundColor: string;
  secondsPerFrame?: number;
  onProgress?: (msg: string) => void;
}): Promise<{ videoUrl: string; blob: Blob; mimeType: string; filename: string }> {
  const {
    videoId,
    videoTitle,
    frames,
    layers,
    referenceWidth,
    referenceHeight,
    targetWidth,
    targetHeight,
    includeVideoBackground,
    backgroundColor,
    secondsPerFrame = 1.5,
    onProgress,
  } = params;

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Failed to create offscreen video canvas');

  // Load thumbnail if needed
  let bgImg: HTMLImageElement | null = null;
  if (includeVideoBackground) {
    if (onProgress) onProgress('Loading video frame background for video render...');
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject();
        img.src = `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;
      });
      if (img.naturalWidth > 120) bgImg = img;
    } catch {
      // Fallback
    }
  }

  // Pre-render each frame to offscreen image bitmap or canvas to ensure smooth 30fps capture
  const frameCanvases: HTMLCanvasElement[] = [];

  for (let i = 0; i < frames.length; i++) {
    if (onProgress) onProgress(`Preparing frame ${i + 1} of ${frames.length}...`);
    const fCanvas = document.createElement('canvas');
    fCanvas.width = targetWidth;
    fCanvas.height = targetHeight;
    const fCtx = fCanvas.getContext('2d');
    if (!fCtx) continue;

    // Draw background
    if (bgImg) {
      fCtx.drawImage(bgImg, 0, 0, targetWidth, targetHeight);
    } else if (backgroundColor !== 'transparent') {
      fCtx.fillStyle = backgroundColor;
      fCtx.fillRect(0, 0, targetWidth, targetHeight);
    } else {
      fCtx.fillStyle = '#151514';
      fCtx.fillRect(0, 0, targetWidth, targetHeight);
    }

    // Draw strokes
    const scaleX = referenceWidth > 0 ? targetWidth / referenceWidth : 1;
    const scaleY = referenceHeight > 0 ? targetHeight / referenceHeight : 1;
    const scaleFactor = (scaleX + scaleY) / 2;

    renderFrameToCanvas(fCtx, frames[i].strokes, layers, scaleX, scaleY, scaleFactor);

    // Draw small timestamp / frame watermark badge in bottom corner
    fCtx.save();
    fCtx.fillStyle = 'rgba(15, 23, 42, 0.75)';
    fCtx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    fCtx.lineWidth = 1;
    const label = `${frames[i].name} · ${frames[i].formattedTime}`;
    fCtx.font = `600 ${Math.max(14, 18 * scaleFactor)}px ui-sans-serif, system-ui, sans-serif`;
    const textWidth = fCtx.measureText(label).width;
    const badgeW = textWidth + 24 * scaleFactor;
    const badgeH = 32 * scaleFactor;
    const badgeX = targetWidth - badgeW - 24 * scaleFactor;
    const badgeY = targetHeight - badgeH - 24 * scaleFactor;

    fCtx.beginPath();
    fCtx.roundRect(badgeX, badgeY, badgeW, badgeH, 6 * scaleFactor);
    fCtx.fill();
    fCtx.stroke();

    fCtx.fillStyle = '#D1A4A3';
    fCtx.fillText(label, badgeX + 12 * scaleFactor, badgeY + badgeH - 10 * scaleFactor);
    fCtx.restore();

    frameCanvases.push(fCanvas);
  }

  // Determine optimal video mime type supported by browser
  let mimeType = 'video/webm';
  let ext = 'webm';

  if (MediaRecorder.isTypeSupported('video/mp4;codecs=avc1')) {
    mimeType = 'video/mp4;codecs=avc1';
    ext = 'mp4';
  } else if (MediaRecorder.isTypeSupported('video/mp4')) {
    mimeType = 'video/mp4';
    ext = 'mp4';
  } else if (MediaRecorder.isTypeSupported('video/webm;codecs=vp9')) {
    mimeType = 'video/webm;codecs=vp9';
    ext = 'webm';
  }

  const stream = canvas.captureStream(30);
  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: 8_000_000, // 8 Mbps for high fidelity 1080p
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const recordingPromise = new Promise<{ blob: Blob }>((resolve) => {
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: mimeType });
      resolve({ blob });
    };
  });

  recorder.start(100);

  // Animate through all frames
  const fps = 30;
  const framesPerKeyframe = Math.round(secondsPerFrame * fps);

  for (let i = 0; i < frameCanvases.length; i++) {
    if (onProgress) {
      onProgress(`Recording video: Keyframe ${i + 1} of ${frameCanvases.length}...`);
    }

    const currentFCanvas = frameCanvases[i];

    for (let f = 0; f < framesPerKeyframe; f++) {
      ctx.clearRect(0, 0, targetWidth, targetHeight);
      ctx.drawImage(currentFCanvas, 0, 0);
      await new Promise((r) => setTimeout(r, 1000 / fps));
    }
  }

  // Hold last frame for 0.5s
  await new Promise((r) => setTimeout(r, 500));

  recorder.stop();
  const { blob } = await recordingPromise;
  const videoUrl = URL.createObjectURL(blob);

  const safeTitle = (videoTitle || 'animation')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 24);
  const filename = `vidsketch_${safeTitle}_${frames.length}keyframes_${targetWidth}x${targetHeight}.${ext}`;

  return { videoUrl, blob, mimeType, filename };
}
