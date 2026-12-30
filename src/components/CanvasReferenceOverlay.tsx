/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  RotateCw,
  Lock,
  Unlock,
  Check,
  Maximize2,
  Sliders,
  Move,
} from 'lucide-react';
import { ReferenceImage } from '../types';
import { Tooltip } from './Tooltip';

interface CanvasReferenceOverlayProps {
  references: ReferenceImage[];
  activeTransformId: string | null;
  onSelectTransform: (id: string | null) => void;
  onUpdate: (id: string, updates: Partial<ReferenceImage>) => void;
  onClose: (id: string) => void;
  isDrawMode?: boolean;
}

export const CanvasReferenceOverlay: React.FC<CanvasReferenceOverlayProps> = ({
  references,
  activeTransformId,
  onSelectTransform,
  onUpdate,
  onClose,
  isDrawMode = false,
}) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const [stageDimensions, setStageDimensions] = useState({ width: 1020, height: 574 });

  // Monitor canvas stage dimensions for clamping
  useEffect(() => {
    const updateDims = () => {
      if (stageRef.current) {
        setStageDimensions({
          width: stageRef.current.clientWidth || 1020,
          height: stageRef.current.clientHeight || 574,
        });
      }
    };
    updateDims();
    window.addEventListener('resize', updateDims);
    return () => window.removeEventListener('resize', updateDims);
  }, []);

  // Visible references in order
  const visibleRefs = references.filter((r) => r.visible);

  // Active item for transformation
  const activeItem = visibleRefs.find((r) => r.id === activeTransformId) || null;

  // Transform interaction state
  const [isDragging, setIsDragging] = useState(false);
  const [isRotating, setIsRotating] = useState(false);
  const [isScaling, setIsScaling] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [centerPoint, setCenterPoint] = useState({ x: 0, y: 0 });
  const [initialScaleData, setInitialScaleData] = useState({
    dist: 1,
    width: 200,
    height: 200,
  });

  const activeBoxRef = useRef<HTMLDivElement>(null);

  // Position drag start
  const handlePointerDownDrag = (e: React.PointerEvent) => {
    if (!activeItem || activeItem.locked) return;
    if ((e.target as HTMLElement).closest('button, input, [data-transform-handle]')) return;

    e.stopPropagation();
    e.preventDefault();
    setIsDragging(true);
    setDragOffset({
      x: e.clientX - activeItem.x,
      y: e.clientY - activeItem.y,
    });
  };

  // Rotation drag start
  const handlePointerDownRotate = (e: React.PointerEvent) => {
    if (!activeItem || activeItem.locked) return;
    e.stopPropagation();
    e.preventDefault();

    if (activeBoxRef.current) {
      const rect = activeBoxRef.current.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      setCenterPoint({ x: cx, y: cy });
    }
    setIsRotating(true);
  };

  // Proportional corner scale drag start (rotation-invariant distance math)
  const handlePointerDownScale = (e: React.PointerEvent) => {
    if (!activeItem || activeItem.locked) return;
    e.stopPropagation();
    e.preventDefault();

    if (activeBoxRef.current) {
      const rect = activeBoxRef.current.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      setCenterPoint({ x: cx, y: cy });
      const initialDist = Math.hypot(e.clientX - cx, e.clientY - cy);
      setInitialScaleData({
        dist: Math.max(10, initialDist),
        width: activeItem.width,
        height: activeItem.height,
      });
    }
    setIsScaling(true);
  };

  // Global mousemove / pointerup listener for smooth drag/rotate/scale
  useEffect(() => {
    if (!isDragging && !isRotating && !isScaling) return;
    if (!activeItem) return;

    const handlePointerMove = (e: PointerEvent) => {
      if (isDragging) {
        const newX = Math.round(e.clientX - dragOffset.x);
        const newY = Math.round(e.clientY - dragOffset.y);
        onUpdate(activeItem.id, { x: newX, y: newY });
      } else if (isRotating) {
        const angleRad = Math.atan2(e.clientY - centerPoint.y, e.clientX - centerPoint.x);
        let angleDeg = Math.round((angleRad * 180) / Math.PI) + 90;
        if (angleDeg < 0) angleDeg += 360;
        if (angleDeg >= 360) angleDeg -= 360;

        // Snapping within 3 degrees of 0, 45, 90, 180, 270
        const snapAngles = [0, 45, 90, 135, 180, 225, 270, 315];
        for (const snap of snapAngles) {
          if (Math.abs(angleDeg - snap) <= 3) {
            angleDeg = snap;
            break;
          }
        }
        onUpdate(activeItem.id, { rotation: angleDeg });
      } else if (isScaling) {
        const currentDist = Math.hypot(e.clientX - centerPoint.x, e.clientY - centerPoint.y);
        const factor = Math.max(0.15, currentDist / initialScaleData.dist);
        const newW = Math.max(50, Math.min(1600, Math.round(initialScaleData.width * factor)));
        const newH = Math.max(50, Math.min(1200, Math.round(initialScaleData.height * factor)));
        onUpdate(activeItem.id, { width: newW, height: newH });
      }
    };

    const handlePointerUp = () => {
      setIsDragging(false);
      setIsRotating(false);
      setIsScaling(false);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [isDragging, isRotating, isScaling, activeItem, dragOffset, centerPoint, initialScaleData, onUpdate]);

  // Compute pinned HUD position strictly clamped inside visible canvas borders
  let hudX = stageDimensions.width / 2;
  let hudY = Math.max(24, stageDimensions.height - 34);

  if (activeItem) {
    const desiredX = activeItem.x + activeItem.width / 2;
    const desiredY = activeItem.y + activeItem.height + 24;

    const margin = 16;
    const hudHalfWidth = 240; // Approximate half width of full HUD
    const hudHalfHeight = 22; // Half height of HUD

    const minX = Math.min(hudHalfWidth + margin, stageDimensions.width / 2);
    const maxX = Math.max(minX, stageDimensions.width - hudHalfWidth - margin);
    const minY = hudHalfHeight + margin;
    const maxY = Math.max(minY, stageDimensions.height - hudHalfHeight - margin);

    hudX = Math.max(minX, Math.min(maxX, desiredX));
    hudY = Math.max(minY, Math.min(maxY, desiredY));
  }

  return (
    <div
      ref={stageRef}
      className="absolute inset-0 z-20 pointer-events-none select-none overflow-hidden"
    >
      {/* 1. All Visible Reference Images */}
      {visibleRefs.map((item) => {
        const isActive = activeItem?.id === item.id;
        const rotation = item.rotation || 0;

        return (
          <div
            key={item.id}
            ref={isActive ? activeBoxRef : undefined}
            style={{
              position: 'absolute',
              left: `${item.x}px`,
              top: `${item.y}px`,
              width: `${item.width}px`,
              height: `${item.height}px`,
              transform: `rotate(${rotation}deg)`,
              transformOrigin: 'center center',
            }}
            className={`transition-[shadow,border] ${
              isActive
                ? 'pointer-events-auto z-25'
                : isDrawMode
                ? 'pointer-events-none z-20'
                : 'pointer-events-auto z-20 cursor-pointer'
            }`}
            onClick={(e) => {
              if (!isActive && !isDrawMode) {
                e.stopPropagation();
                onSelectTransform(item.id);
              }
            }}
          >
            {/* Image container & drag area */}
            <div
              className={`w-full h-full relative ${
                isActive
                  ? item.locked
                    ? 'border-2 border-[#D1A4A3]/50 rounded-sm'
                    : 'border-2 border-[#D1A4A3] shadow-2xl rounded-sm cursor-move'
                  : 'hover:border hover:border-[#D1A4A3]/40'
              }`}
              onPointerDown={isActive ? handlePointerDownDrag : undefined}
            >
              <img
                src={item.url}
                alt={item.name}
                style={{ opacity: item.opacity }}
                className="w-full h-full object-contain pointer-events-none select-none rounded-sm"
                draggable={false}
              />

              {/* On-Image Handles (Corner Scaling & Rotation Stalk) */}
              {isActive && !item.locked && (
                <>
                  {/* Rotation Stalk */}
                  <div className="absolute left-1/2 -top-6 -translate-x-1/2 w-0.5 h-6 bg-[#D1A4A3] pointer-events-none" />

                  {/* Circular Rotation Handle */}
                  <div
                    data-transform-handle="true"
                    onPointerDown={handlePointerDownRotate}
                    className="absolute left-1/2 -top-9 -translate-x-1/2 w-4 h-4 rounded-full bg-[#D1A4A3] border-2 border-[#151514] cursor-grab active:cursor-grabbing shadow-lg hover:scale-125 transition-transform flex items-center justify-center pointer-events-auto"
                    title="Drag to rotate image"
                  >
                    <div className="w-1 h-1 rounded-full bg-[#151514]" />
                  </div>

                  {/* 4 Corner Scale Handles */}
                  <div
                    data-transform-handle="true"
                    onPointerDown={handlePointerDownScale}
                    className="absolute -top-1.5 -left-1.5 w-3 h-3 rounded-full bg-[#D1A4A3] border-2 border-[#151514] cursor-nwse-resize hover:scale-125 transition-transform pointer-events-auto shadow-sm"
                    title="Drag to scale image"
                  />
                  <div
                    data-transform-handle="true"
                    onPointerDown={handlePointerDownScale}
                    className="absolute -top-1.5 -right-1.5 w-3 h-3 rounded-full bg-[#D1A4A3] border-2 border-[#151514] cursor-nesw-resize hover:scale-125 transition-transform pointer-events-auto shadow-sm"
                    title="Drag to scale image"
                  />
                  <div
                    data-transform-handle="true"
                    onPointerDown={handlePointerDownScale}
                    className="absolute -bottom-1.5 -right-1.5 w-3 h-3 rounded-full bg-[#D1A4A3] border-2 border-[#151514] cursor-nwse-resize hover:scale-125 transition-transform pointer-events-auto shadow-sm"
                    title="Drag to scale image"
                  />
                  <div
                    data-transform-handle="true"
                    onPointerDown={handlePointerDownScale}
                    className="absolute -bottom-1.5 -left-1.5 w-3 h-3 rounded-full bg-[#D1A4A3] border-2 border-[#151514] cursor-nesw-resize hover:scale-125 transition-transform pointer-events-auto shadow-sm"
                    title="Drag to scale image"
                  />
                </>
              )}
            </div>
          </div>
        );
      })}

      {/* 2. Pinned Clamped Transform HUD (Always 100% inside visible canvas borders) */}
      {activeItem && (
        <div
          style={{
            position: 'absolute',
            left: `${hudX}px`,
            top: `${hudY}px`,
            transform: 'translate(-50%, -50%)',
          }}
          className="flex items-center gap-2.5 bg-[#1C1B1A]/95 backdrop-blur-md px-3 py-1.5 rounded-lg border border-[#2B2B2B] shadow-[0_8px_32px_rgba(0,0,0,0.7)] pointer-events-auto z-40 whitespace-nowrap animate-in fade-in duration-100"
          onPointerDown={(e) => e.stopPropagation()}
        >
          {/* Image Title */}
          <span
            className="text-[11px] font-medium text-[#F5F5F4] truncate max-w-[85px]"
            title={activeItem.name}
          >
            {activeItem.name}
          </span>

          <div className="w-px h-3.5 bg-[#2B2B2B]" />

          {/* Scale Control Slider: Allows scaling down even if corners are far out of canvas! */}
          <div className="flex items-center gap-1.5" title="Scale size">
            <Maximize2 className="w-3 h-3 text-[#93A571]" />
            <input
              type="range"
              min="60"
              max="1400"
              step="10"
              value={activeItem.width}
              onChange={(e) => {
                const newW = parseInt(e.target.value, 10);
                const aspect = activeItem.width / (activeItem.height || 1);
                const newH = Math.max(40, Math.round(newW / (aspect || 1)));
                onUpdate(activeItem.id, { width: newW, height: newH });
              }}
              className="w-14 h-1 bg-[#2B2B2B] rounded-lg appearance-none cursor-pointer accent-[#D1A4A3]"
            />
            <span className="text-[10px] font-mono text-[#F5F5F4] w-8 text-right">
              {activeItem.width}px
            </span>
          </div>

          <div className="w-px h-3.5 bg-[#2B2B2B]" />

          {/* Rotate Step +90 Button & Angle readout */}
          <Tooltip label="Rotate 90° clockwise" position="bottom">
            <button
              onClick={() =>
                onUpdate(activeItem.id, {
                  rotation: ((activeItem.rotation || 0) + 90) % 360,
                })
              }
              className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono text-[#93A571] hover:text-[#D1A4A3] hover:bg-[#262422] transition-colors cursor-pointer"
            >
              <RotateCw className="w-3 h-3" />
              <span>{activeItem.rotation || 0}°</span>
            </button>
          </Tooltip>

          <div className="w-px h-3.5 bg-[#2B2B2B]" />

          {/* Opacity Control */}
          <div className="flex items-center gap-1.5" title="Tracing Opacity">
            <Sliders className="w-3 h-3 text-[#93A571]" />
            <input
              type="range"
              min="0.1"
              max="1"
              step="0.05"
              value={activeItem.opacity}
              onChange={(e) =>
                onUpdate(activeItem.id, {
                  opacity: parseFloat(e.target.value),
                })
              }
              className="w-14 h-1 bg-[#2B2B2B] rounded-lg appearance-none cursor-pointer accent-[#D1A4A3]"
            />
            <span className="text-[10px] font-mono text-[#F5F5F4] w-6 text-right">
              {Math.round(activeItem.opacity * 100)}%
            </span>
          </div>

          <div className="w-px h-3.5 bg-[#2B2B2B]" />

          {/* Lock / Unlock Toggle: When locked, artist can sketch directly over image without moving */}
          <Tooltip
            label={
              activeItem.locked
                ? 'Locked (drawing passes through). Click to unlock transform'
                : 'Lock in place to trace'
            }
            position="bottom"
          >
            <button
              onClick={() => onUpdate(activeItem.id, { locked: !activeItem.locked })}
              className={`p-1 rounded transition-colors cursor-pointer ${
                activeItem.locked
                  ? 'bg-[#D1A4A3] text-[#151514]'
                  : 'text-[#9F9F9F] hover:text-[#D1A4A3] hover:bg-[#262422]'
              }`}
            >
              {activeItem.locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
            </button>
          </Tooltip>

          {/* Done / Close Transform Box */}
          <Tooltip label="Done with Transform" position="bottom">
            <button
              onClick={() => onSelectTransform(null)}
              className="p-1 rounded bg-[#262422] text-[#93A571] hover:text-[#D1A4A3] transition-colors cursor-pointer"
            >
              <Check className="w-3 h-3" />
            </button>
          </Tooltip>
        </div>
      )}
    </div>
  );
};
