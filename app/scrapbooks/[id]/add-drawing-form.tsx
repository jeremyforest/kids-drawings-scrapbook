"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Drawing } from "@/lib/types";

export function AddDrawingForm({
  scrapbookId,
  availableDrawings,
}: {
  scrapbookId: string;
  availableDrawings: Drawing[];
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const [adding, setAdding] = useState(false);
  const router = useRouter();

  async function handleAdd() {
    if (selected.length === 0) return;
    setAdding(true);

    try {
      for (const drawingId of selected) {
        await fetch(`/api/scrapbooks/${scrapbookId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ drawingId }),
        });
      }
      router.refresh();
      setSelected([]);
    } finally {
      setAdding(false);
    }
  }

  return (
    <div>
      <div className="grid grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2 mb-4">
        {availableDrawings.map((drawing) => (
          <button
            key={drawing.id}
            onClick={() =>
              setSelected((prev) =>
                prev.includes(drawing.id)
                  ? prev.filter((id) => id !== drawing.id)
                  : [...prev, drawing.id]
              )
            }
            className={`relative rounded-lg overflow-hidden border-2 transition-colors ${
              selected.includes(drawing.id)
                ? "border-blue-500 ring-2 ring-blue-200"
                : "border-transparent hover:border-zinc-300"
            }`}
          >
            <img
              src={drawing.url}
              alt={drawing.originalName}
              className="w-full h-20 object-cover"
            />
            {selected.includes(drawing.id) && (
              <div className="absolute inset-0 bg-blue-500/20 flex items-center justify-center">
                <svg
                  className="w-6 h-6 text-blue-600"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
            )}
          </button>
        ))}
      </div>
      <button
        onClick={handleAdd}
        disabled={selected.length === 0 || adding}
        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-zinc-300 disabled:cursor-not-allowed transition-colors"
      >
        {adding
          ? "Adding..."
          : `Add ${selected.length || ""} Drawing${selected.length !== 1 ? "s" : ""}`}
      </button>
    </div>
  );
}
