"use client";

import { useRef } from "react";
import { BookPage, Drawing, PlacedItem } from "@/lib/types";
import { PAGE_HEIGHT, PAGE_WIDTH } from "@/lib/layout";

type DragMode = "move" | "resize" | "rotate";

interface DragState {
  mode: DragMode;
  index: number;
  startPointer: { x: number; y: number };
  itemStart: PlacedItem;
  startAngle: number;
}

export function InteractivePage({
  page,
  getDrawing,
  selected,
  onSelect,
  onChange,
}: {
  page: BookPage;
  getDrawing: (id: string) => Drawing | undefined;
  selected: number | null;
  onSelect: (index: number | null) => void;
  onChange: (items: PlacedItem[]) => void;
}) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);

  function toPagePoint(e: React.PointerEvent): { x: number; y: number } {
    const rect = canvasRef.current!.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * PAGE_WIDTH,
      y: ((e.clientY - rect.top) / rect.height) * PAGE_HEIGHT,
    };
  }

  function startDrag(
    e: React.PointerEvent,
    mode: DragMode,
    index: number
  ) {
    e.stopPropagation();
    e.preventDefault();
    onSelect(index);
    const pt = toPagePoint(e);
    const item = page.items[index];
    dragRef.current = {
      mode,
      index,
      startPointer: pt,
      itemStart: { ...item },
      startAngle: Math.atan2(pt.y - item.y, pt.x - item.x),
    };
    canvasRef.current?.setPointerCapture(e.pointerId);
  }

  function handlePointerMove(e: React.PointerEvent) {
    const drag = dragRef.current;
    if (!drag) return;
    const pt = toPagePoint(e);
    const start = drag.itemStart;
    let updated: PlacedItem;

    if (drag.mode === "move") {
      updated = {
        ...start,
        x: Math.min(PAGE_WIDTH, Math.max(0, start.x + pt.x - drag.startPointer.x)),
        y: Math.min(PAGE_HEIGHT, Math.max(0, start.y + pt.y - drag.startPointer.y)),
      };
    } else if (drag.mode === "resize") {
      const phi = (start.rotation * Math.PI) / 180;
      const cos = Math.cos(phi);
      const sin = Math.sin(phi);
      const vx = pt.x - start.x;
      const vy = pt.y - start.y;
      const localX = vx * cos + vy * sin;
      const localY = -vx * sin + vy * cos;
      const scale = Math.max(
        0.05,
        Math.abs(localX) / (start.w / 2),
        Math.abs(localY) / (start.h / 2)
      );
      const w = Math.min(PAGE_WIDTH * 2, Math.max(20, start.w * scale));
      updated = { ...start, w, h: w / (start.w / start.h) };
    } else {
      const angle = Math.atan2(pt.y - start.y, pt.x - start.x);
      let rotation = start.rotation + ((angle - drag.startAngle) * 180) / Math.PI;
      if (e.shiftKey) rotation = Math.round(rotation / 15) * 15;
      updated = { ...start, rotation };
    }

    onChange(
      page.items.map((item, i) => (i === drag.index ? updated : item))
    );
  }

  function endDrag(e: React.PointerEvent) {
    if (!dragRef.current) return;
    dragRef.current = null;
    if (canvasRef.current?.hasPointerCapture(e.pointerId)) {
      canvasRef.current.releasePointerCapture(e.pointerId);
    }
  }

  return (
    <div
      ref={canvasRef}
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onSelect(null);
      }}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      className="relative w-full bg-white border border-zinc-300 dark:border-zinc-700 shadow-sm touch-none select-none"
      style={{ aspectRatio: `${PAGE_WIDTH} / ${PAGE_HEIGHT}` }}
    >
      {page.items.length === 0 && (
        <div className="absolute inset-4 border-2 border-dashed border-zinc-300 dark:border-zinc-700 flex items-center justify-center text-zinc-400 text-sm pointer-events-none">
          Click a drawing in the tray to place it here
        </div>
      )}
      {page.items.map((item, i) => {
        const drawing = getDrawing(item.drawingId);
        if (!drawing) return null;
        const isSelected = selected === i;
        return (
          <div
            key={`${item.drawingId}-${i}`}
            onPointerDown={(e) => startDrag(e, "move", i)}
            className={`absolute cursor-move ${
              isSelected ? "ring-2 ring-blue-500" : ""
            }`}
            style={{
              left: `${((item.x - item.w / 2) / PAGE_WIDTH) * 100}%`,
              top: `${((item.y - item.h / 2) / PAGE_HEIGHT) * 100}%`,
              width: `${(item.w / PAGE_WIDTH) * 100}%`,
              height: `${(item.h / PAGE_HEIGHT) * 100}%`,
              transform: `rotate(${item.rotation}deg)`,
            }}
          >
            <img
              src={drawing.url}
              alt={drawing.originalName}
              draggable={false}
              className="w-full h-full object-contain pointer-events-none"
            />
            {isSelected && (
              <>
                <button
                  type="button"
                  aria-label="Resize drawing"
                  onPointerDown={(e) => startDrag(e, "resize", i)}
                  className="absolute -bottom-2 -right-2 w-4 h-4 bg-blue-600 border-2 border-white rounded-sm cursor-nwse-resize"
                />
                <button
                  type="button"
                  aria-label="Rotate drawing"
                  onPointerDown={(e) => startDrag(e, "rotate", i)}
                  className="absolute -top-8 left-1/2 -translate-x-1/2 w-5 h-5 bg-white border-2 border-blue-600 rounded-full cursor-grab"
                  title="Drag to rotate (hold Shift to snap to 15°)"
                />
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}
