import React, { useRef, useEffect, useCallback } from 'react';
import { DrawingStroke, DrawingTool, Point, Layer, EraserMode } from '../types';
import { renderAllStrokes, renderStroke } from '../utils/canvasRenderer';

interface DrawingCanvasProps {
  tool: DrawingTool;
  color: string;
  strokeWidth: number;
  isDrawMode: boolean;
  strokes: { [layerId: string]: DrawingStroke[] };
  layers: Layer[];
  activeLayerId: string;
  onStrokesChange: (strokes: { [layerId: string]: DrawingStroke[] }) => void;
  onReferenceDimensionsChange: (width: number, height: number) => void;
  onOpenTextInput?: (pos: Point) => void;
  onionSkinStrokes?: { [layerId: string]: DrawingStroke[] };
  eraserMode?: EraserMode;
  eraserSize?: number;
  pressureEnabled?: boolean;
}

// Distance from point (px, py) to line segment (x1, y1) - (x2, y2)
function distToSegment(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
  const l2 = (x2 - x1) ** 2 + (y2 - y1) ** 2;
  if (l2 === 0) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * (x2 - x1)), py - (y1 + t * (y2 - y1)));
}

export const DrawingCanvas: React.FC<DrawingCanvasProps> = ({
  tool,
  color,
  strokeWidth,
  isDrawMode,
  strokes,
  layers,
  activeLayerId,
  onStrokesChange,
  onReferenceDimensionsChange,
  onOpenTextInput,
  onionSkinStrokes,
  eraserMode = 'brush',
  eraserSize = 14,
  pressureEnabled = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const baseCanvasRef = useRef<HTMLCanvasElement>(null);
  const activeCanvasRef = useRef<HTMLCanvasElement>(null);
  const eraserCursorRef = useRef<HTMLDivElement>(null);

  const strokesRef = useRef<{ [layerId: string]: DrawingStroke[] }>(strokes);
  strokesRef.current = strokes;

  const layersRef = useRef<Layer[]>(layers);
  layersRef.current = layers;

  const activeLayerIdRef = useRef<string>(activeLayerId);
  activeLayerIdRef.current = activeLayerId;

  const onionSkinRef = useRef<{ [layerId: string]: DrawingStroke[] } | undefined>(onionSkinStrokes);
  onionSkinRef.current = onionSkinStrokes;

  const isDrawingRef = useRef(false);
  const activeStrokeRef = useRef<DrawingStroke | null>(null);
  const dimensionsRef = useRef({ width: 1280, height: 720 });

  const activeLayer = layers.find((l) => l.id === activeLayerId);
  const isLocked = activeLayer?.locked === true;

  const eraserRadius = Math.max(4, eraserSize);

  // Render committed strokes + onion skin onto base canvas across all visible layers
  const renderBaseCanvas = useCallback(() => {
    const canvas = baseCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width: w, height: h } = dimensionsRef.current;
    if (w <= 0 || h <= 0) return;

    const dpr = window.devicePixelRatio || 1;
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    renderAllStrokes({
      ctx,
      strokes: strokesRef.current,
      width: w,
      height: h,
      referenceWidth: w,
      referenceHeight: h,
      onionSkinStrokes: onionSkinRef.current,
      layers: layersRef.current,
    });

    ctx.restore();
  }, []);

  // Real-time render for active in-progress stroke on the overlay canvas
  const renderActiveStroke = useCallback(() => {
    const canvas = activeCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear active overlay layer
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const active = activeStrokeRef.current;
    if (!active) return;

    const dpr = window.devicePixelRatio || 1;
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const curLayer = layersRef.current.find((l) => l.id === activeLayerIdRef.current);
    if (curLayer) {
      ctx.globalAlpha = curLayer.opacity * (active.tool === 'highlighter' ? 0.45 : (active.opacity ?? 1));
    }
    renderStroke(ctx, active, 1, 1, 1);
    ctx.restore();
  }, []);

  const onReferenceDimensionsChangeRef = useRef(onReferenceDimensionsChange);
  onReferenceDimensionsChangeRef.current = onReferenceDimensionsChange;

  // Update canvas resolution and reference dimensions on resize
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      const w = Math.round(rect.width);
      const h = Math.round(rect.height);

      if (w > 0 && h > 0) {
        if (dimensionsRef.current.width !== w || dimensionsRef.current.height !== h) {
          dimensionsRef.current = { width: w, height: h };
          onReferenceDimensionsChangeRef.current?.(w, h);
        }

        const dpr = window.devicePixelRatio || 1;

        if (baseCanvasRef.current) {
          baseCanvasRef.current.width = w * dpr;
          baseCanvasRef.current.height = h * dpr;
          baseCanvasRef.current.style.width = `${w}px`;
          baseCanvasRef.current.style.height = `${h}px`;
        }

        if (activeCanvasRef.current) {
          activeCanvasRef.current.width = w * dpr;
          activeCanvasRef.current.height = h * dpr;
          activeCanvasRef.current.style.width = `${w}px`;
          activeCanvasRef.current.style.height = `${h}px`;
        }

        renderBaseCanvas();
        renderActiveStroke();
      }
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(container);

    return () => observer.disconnect();
  }, [renderBaseCanvas, renderActiveStroke]);

  // Redraw base canvas when committed strokes, layers, or onionSkinStrokes change
  useEffect(() => {
    renderBaseCanvas();
  }, [strokes, layers, onionSkinStrokes, renderBaseCanvas]);

  const getCanvasPoint = (e: MouseEvent | PointerEvent | React.PointerEvent): Point => {
    const canvas = activeCanvasRef.current;
    if (!canvas) return { x: 0, y: 0, pressure: 0.5 };
    const rect = canvas.getBoundingClientRect();
    const rawPressure = 'pressure' in e && typeof e.pressure === 'number' && e.pressure > 0 ? e.pressure : 0.5;
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      pressure: rawPressure,
    };
  };

  const updateEraserCursor = (pt: Point, visible: boolean) => {
    const el = eraserCursorRef.current;
    if (!el) return;
    if (!visible) {
      el.style.display = 'none';
      return;
    }
    el.style.display = 'flex';
    el.style.transform = `translate3d(${pt.x - eraserRadius}px, ${pt.y - eraserRadius}px, 0)`;
  };

  const checkStrokeCollision = (point: Point, stroke: DrawingStroke, radius = eraserRadius): boolean => {
    const threshold = Math.max(radius, stroke.width * 1.5);

    if (stroke.points.length === 0) return false;

    if (stroke.tool === 'pen' || stroke.tool === 'highlighter') {
      if (stroke.points.length === 1) {
        return Math.hypot(stroke.points[0].x - point.x, stroke.points[0].y - point.y) <= threshold;
      }
      for (let i = 0; i < stroke.points.length - 1; i++) {
        const p1 = stroke.points[i];
        const p2 = stroke.points[i + 1];
        if (distToSegment(point.x, point.y, p1.x, p1.y, p2.x, p2.y) <= threshold) {
          return true;
        }
      }
      return false;
    }

    if (stroke.tool === 'line' || stroke.tool === 'arrow') {
      const p1 = stroke.points[0];
      const p2 = stroke.points[stroke.points.length - 1];
      return distToSegment(point.x, point.y, p1.x, p1.y, p2.x, p2.y) <= threshold;
    }

    if (stroke.tool === 'rect') {
      const p1 = stroke.points[0];
      const p2 = stroke.points[stroke.points.length - 1];
      const minX = Math.min(p1.x, p2.x);
      const maxX = Math.max(p1.x, p2.x);
      const minY = Math.min(p1.y, p2.y);
      const maxY = Math.max(p1.y, p2.y);

      return (
        distToSegment(point.x, point.y, minX, minY, maxX, minY) <= threshold ||
        distToSegment(point.x, point.y, maxX, minY, maxX, maxY) <= threshold ||
        distToSegment(point.x, point.y, maxX, maxY, minX, maxY) <= threshold ||
        distToSegment(point.x, point.y, minX, maxY, minX, minY) <= threshold
      );
    }

    if (stroke.tool === 'circle') {
      const p1 = stroke.points[0];
      const p2 = stroke.points[stroke.points.length - 1];
      const rx = Math.abs(p2.x - p1.x) / 2;
      const ry = Math.abs(p2.y - p1.y) / 2;
      const cx = Math.min(p1.x, p2.x) + rx;
      const cy = Math.min(p1.y, p2.y) + ry;

      if (rx === 0 || ry === 0) return false;
      const d = Math.hypot((point.x - cx) / rx, (point.y - cy) / ry);
      return Math.abs(d - 1) * Math.max(rx, ry) <= threshold;
    }

    if (stroke.tool === 'text') {
      const p = stroke.points[0];
      return Math.hypot(p.x - point.x, p.y - point.y) <= threshold + 40;
    }

    return false;
  };

  // Convert any stroke into a dense point array (~2.5px spacing) for accurate, bit-by-bit brush carving
  const strokeToDensePoints = (stroke: DrawingStroke): Point[] => {
    if (stroke.points.length === 0) return [];
    if (stroke.points.length === 1) return stroke.points;

    if (stroke.tool === 'pen' || stroke.tool === 'highlighter') {
      const dense: Point[] = [stroke.points[0]];
      for (let i = 0; i < stroke.points.length - 1; i++) {
        const p1 = stroke.points[i];
        const p2 = stroke.points[i + 1];
        const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
        const steps = Math.max(1, Math.ceil(dist / 2.5));
        for (let s = 1; s <= steps; s++) {
          const t = s / steps;
          dense.push({
            x: p1.x + t * (p2.x - p1.x),
            y: p1.y + t * (p2.y - p1.y),
            pressure: (p1.pressure ?? 0.5) * (1 - t) + (p2.pressure ?? 0.5) * t,
          });
        }
      }
      return dense;
    }

    if (stroke.tool === 'line' || stroke.tool === 'arrow') {
      const p1 = stroke.points[0];
      const p2 = stroke.points[stroke.points.length - 1];
      const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      const steps = Math.max(1, Math.ceil(dist / 2.5));
      const dense: Point[] = [];
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        dense.push({
          x: p1.x + t * (p2.x - p1.x),
          y: p1.y + t * (p2.y - p1.y),
          pressure: 0.5,
        });
      }
      return dense;
    }

    if (stroke.tool === 'rect') {
      const p1 = stroke.points[0];
      const p2 = stroke.points[stroke.points.length - 1];
      const minX = Math.min(p1.x, p2.x);
      const maxX = Math.max(p1.x, p2.x);
      const minY = Math.min(p1.y, p2.y);
      const maxY = Math.max(p1.y, p2.y);
      const corners = [
        { x: minX, y: minY },
        { x: maxX, y: minY },
        { x: maxX, y: maxY },
        { x: minX, y: maxY },
        { x: minX, y: minY },
      ];
      const dense: Point[] = [];
      for (let i = 0; i < 4; i++) {
        const c1 = corners[i];
        const c2 = corners[i + 1];
        const dist = Math.hypot(c2.x - c1.x, c2.y - c1.y);
        const steps = Math.max(1, Math.ceil(dist / 2.5));
        for (let s = 0; s < steps; s++) {
          const t = s / steps;
          dense.push({ x: c1.x + t * (c2.x - c1.x), y: c1.y + t * (c2.y - c1.y), pressure: 0.5 });
        }
      }
      return dense;
    }

    if (stroke.tool === 'circle') {
      const p1 = stroke.points[0];
      const p2 = stroke.points[stroke.points.length - 1];
      const rx = Math.abs(p2.x - p1.x) / 2;
      const ry = Math.abs(p2.y - p1.y) / 2;
      const cx = Math.min(p1.x, p2.x) + rx;
      const cy = Math.min(p1.y, p2.y) + ry;
      const steps = Math.max(32, Math.ceil((2 * Math.PI * Math.max(rx, ry)) / 2.5));
      const dense: Point[] = [];
      for (let s = 0; s < steps; s++) {
        const theta = (s / steps) * 2 * Math.PI;
        dense.push({
          x: cx + rx * Math.cos(theta),
          y: cy + ry * Math.sin(theta),
          pressure: 0.5,
        });
      }
      return dense;
    }

    return stroke.points;
  };

  // Brush eraser splits freehand strokes bit-by-bit
  const eraseStrokeWithBrush = (stroke: DrawingStroke, point: Point, radius: number): DrawingStroke[] => {
    if (stroke.tool === 'text') {
      return Math.hypot(stroke.points[0].x - point.x, stroke.points[0].y - point.y) <= radius + 30 ? [] : [stroke];
    }

    const effectiveRadius = radius + stroke.width * 0.4;

    // Fast collision check: does eraser touch the stroke?
    if (!checkStrokeCollision(point, stroke, effectiveRadius)) {
      return [stroke];
    }

    // Densify stroke into continuous points
    const densePoints = strokeToDensePoints(stroke);
    if (densePoints.length === 0) return [];

    const isInside = (p: Point) => Math.hypot(p.x - point.x, p.y - point.y) <= effectiveRadius;

    // Check if any point is actually inside
    const hasPointInside = densePoints.some(isInside);
    if (!hasPointInside) {
      return [stroke];
    }

    // Carve out inside points, partition surviving contiguous points into sub-strokes
    const subGroups: Point[][] = [];
    let curGroup: Point[] = [];

    for (const p of densePoints) {
      if (!isInside(p)) {
        curGroup.push(p);
      } else {
        if (curGroup.length > 0) {
          subGroups.push(curGroup);
          curGroup = [];
        }
      }
    }
    if (curGroup.length > 0) {
      subGroups.push(curGroup);
    }

    if (subGroups.length === 0) {
      return [];
    }

    return subGroups.map((pts, idx) => ({
      ...stroke,
      id: idx === 0 ? stroke.id : `${stroke.id}_b_${idx}_${Date.now()}`,
      tool: stroke.tool === 'highlighter' ? 'highlighter' : 'pen',
      points: pts,
    }));
  };

  const eraseAtPoint = (point: Point) => {
    // Cannot erase on locked layer
    if (isLocked) return;
    const currentLayerStrokes = strokesRef.current[activeLayerId] ?? [];

    if (eraserMode === 'object') {
      // Object Eraser: removes entire stroke on contact
      const remaining = currentLayerStrokes.filter((s) => !checkStrokeCollision(point, s, eraserRadius));
      if (remaining.length !== currentLayerStrokes.length) {
        const nextStrokes = {
          ...strokesRef.current,
          [activeLayerId]: remaining,
        };
        strokesRef.current = nextStrokes;
        onStrokesChange(nextStrokes);
      }
    } else {
      // Brush Eraser: removes bit by bit
      let changed = false;
      const nextList: DrawingStroke[] = [];
      for (const s of currentLayerStrokes) {
        const after = eraseStrokeWithBrush(s, point, eraserRadius);
        if (after.length !== 1 || after[0].points.length !== s.points.length) {
          changed = true;
        }
        nextList.push(...after);
      }
      if (changed) {
        const nextStrokes = {
          ...strokesRef.current,
          [activeLayerId]: nextList,
        };
        strokesRef.current = nextStrokes;
        onStrokesChange(nextStrokes);
      }
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawMode) return;
    if (isLocked) return; // Silently ignore draw action when layer is locked
    const pt = getCanvasPoint(e);

    // Eraser tool
    if (tool === 'eraser') {
      updateEraserCursor(pt, true);
      eraseAtPoint(pt);
      isDrawingRef.current = true;
      return;
    }

    // Text tool
    if (tool === 'text') {
      if (onOpenTextInput) {
        onOpenTextInput(pt);
      }
      return;
    }

    try {
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      // Ignore
    }

    isDrawingRef.current = true;

    const newStroke: DrawingStroke = {
      id: `stroke_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      tool,
      points: [pt],
      color,
      width: strokeWidth,
      opacity: tool === 'highlighter' ? 0.45 : 1,
      pressureEnabled: tool === 'pen' && pressureEnabled,
    };

    activeStrokeRef.current = newStroke;
    renderActiveStroke();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawMode) return;
    const pt = getCanvasPoint(e);

    if (tool === 'eraser') {
      updateEraserCursor(pt, !isLocked);
      if ((e.buttons === 1 || isDrawingRef.current) && !isLocked) {
        eraseAtPoint(pt);
      }
      return;
    }

    if (!isDrawingRef.current || !activeStrokeRef.current || isLocked) return;

    const active = activeStrokeRef.current;

    if (active.tool === 'pen' || active.tool === 'highlighter') {
      const nativeEv = e.nativeEvent;
      const coalesced =
        nativeEv && typeof (nativeEv as any).getCoalescedEvents === 'function'
          ? (nativeEv as any).getCoalescedEvents()
          : [e];

      let hasNewPoints = false;
      for (const cEv of coalesced) {
        const cPt = getCanvasPoint(cEv);
        const lastPt = active.points[active.points.length - 1];
        if (!lastPt || Math.hypot(cPt.x - lastPt.x, cPt.y - lastPt.y) >= 1) {
          active.points.push(cPt);
          hasNewPoints = true;
        }
      }

      if (hasNewPoints) {
        renderActiveStroke();
      }
    } else {
      active.points = [active.points[0], pt];
      renderActiveStroke();
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (tool === 'eraser') {
      isDrawingRef.current = false;
      return;
    }

    if (!isDrawingRef.current || !activeStrokeRef.current || isLocked) {
      isDrawingRef.current = false;
      activeStrokeRef.current = null;
      return;
    }

    try {
      (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }

    isDrawingRef.current = false;
    const finishedStroke = activeStrokeRef.current;
    activeStrokeRef.current = null;

    // Clear active canvas layer
    const canvas = activeCanvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }

    // Commit new stroke to active layer of current keyframe
    if (finishedStroke.points.length > 0) {
      const layerStrokes = strokesRef.current[activeLayerId] ?? [];
      const nextStrokes = {
        ...strokesRef.current,
        [activeLayerId]: [...layerStrokes, finishedStroke],
      };
      strokesRef.current = nextStrokes;
      onStrokesChange(nextStrokes);
    }
  };

  const handlePointerLeave = () => {
    updateEraserCursor({ x: 0, y: 0 }, false);
    if (isDrawingRef.current && tool === 'eraser') {
      isDrawingRef.current = false;
    }
  };

  return (
    <div
      ref={containerRef}
      className={`absolute inset-0 z-30 overflow-hidden ${
        !isDrawMode
          ? 'pointer-events-none'
          : isLocked
          ? 'cursor-not-allowed pointer-events-auto'
          : tool === 'eraser'
          ? 'cursor-none pointer-events-auto'
          : 'cursor-crosshair pointer-events-auto'
      }`}
    >
      {/* Base Canvas: Committed strokes & Onion skin */}
      <canvas
        ref={baseCanvasRef}
        className="absolute inset-0 w-full h-full block pointer-events-none"
      />

      {/* Active Canvas: Real-time drawing layer */}
      <canvas
        ref={activeCanvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerLeave}
        className={`absolute inset-0 w-full h-full block touch-none select-none ${
          isDrawMode ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
      />

      {/* Eraser Cursor Ring */}
      {isDrawMode && tool === 'eraser' && !isLocked && (
        <div
          ref={eraserCursorRef}
          className={`pointer-events-none absolute left-0 top-0 rounded-full border-2 flex items-center justify-center will-change-transform ${
            eraserMode === 'object'
              ? 'border-[#93A571] bg-[#93A571]/20'
              : 'border-[#D1A4A3] bg-[#D1A4A3]/20'
          }`}
          style={{
            display: 'none',
            width: `${eraserRadius * 2}px`,
            height: `${eraserRadius * 2}px`,
          }}
        >
          <div
            className={`w-1.5 h-1.5 rounded-full shadow-sm ${
              eraserMode === 'object' ? 'bg-[#93A571]' : 'bg-white'
            }`}
          />
        </div>
      )}
    </div>
  );
};
