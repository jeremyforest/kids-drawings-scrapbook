import { BookPage, Drawing } from "@/lib/types";
import { PAGE_HEIGHT, PAGE_WIDTH } from "@/lib/layout";

export function PagePreview({
  page,
  getDrawing,
}: {
  page: BookPage;
  getDrawing: (id: string) => Drawing | undefined;
}) {
  return (
    <div
      className="relative w-full bg-white border border-zinc-300 dark:border-zinc-700"
      style={{ aspectRatio: `${PAGE_WIDTH} / ${PAGE_HEIGHT}` }}
    >
      {page.items.length === 0 && (
        <div className="absolute inset-4 border-2 border-dashed border-zinc-300 dark:border-zinc-700 flex items-center justify-center text-zinc-400 text-xs">
          Empty page
        </div>
      )}
      {page.items.map((item, i) => {
        const drawing = getDrawing(item.drawingId);
        if (!drawing) return null;
        return (
          <div
            key={`${item.drawingId}-${i}`}
            className="absolute"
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
              className="w-full h-full object-contain"
            />
          </div>
        );
      })}
    </div>
  );
}
