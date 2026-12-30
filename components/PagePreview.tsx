import { Drawing, PageLayout } from "@/lib/types";
import {
  PAGE_HEIGHT,
  PAGE_WIDTH,
  getPageSlots,
} from "@/lib/layout";

export function PagePreview({
  layout,
  drawings,
  onSlotClick,
  slotLabels,
}: {
  layout: PageLayout;
  drawings: (Drawing | undefined)[];
  onSlotClick?: (index: number) => void;
  slotLabels?: string[];
}) {
  const slots = getPageSlots(layout);

  return (
    <div
      className="relative w-full bg-white border border-zinc-300 dark:border-zinc-700 shadow-sm"
      style={{ aspectRatio: `${PAGE_WIDTH} / ${PAGE_HEIGHT}` }}
    >
      {slots.map((slot, i) => {
        const drawing = drawings[i];
        const style = {
          left: `${(slot.x / PAGE_WIDTH) * 100}%`,
          top: `${(slot.y / PAGE_HEIGHT) * 100}%`,
          width: `${(slot.w / PAGE_WIDTH) * 100}%`,
          height: `${(slot.h / PAGE_HEIGHT) * 100}%`,
        };
        const content = drawing ? (
          <img
            src={drawing.url}
            alt={drawing.originalName}
            className="w-full h-full object-contain"
          />
        ) : (
          <div className="w-full h-full border-2 border-dashed border-zinc-300 dark:border-zinc-700 flex items-center justify-center text-zinc-400 text-xs">
            {slotLabels?.[i] ?? "Empty"}
          </div>
        );

        if (onSlotClick) {
          return (
            <button
              key={i}
              type="button"
              onClick={() => onSlotClick(i)}
              style={style}
              className="absolute group"
              title={drawing ? "Click to remove from page" : "Empty slot"}
            >
              {content}
              {drawing && (
                <span className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-5 h-5 text-xs items-center justify-center hidden group-hover:flex">
                  ×
                </span>
              )}
            </button>
          );
        }

        return (
          <div key={i} style={style} className="absolute">
            {content}
          </div>
        );
      })}
    </div>
  );
}
