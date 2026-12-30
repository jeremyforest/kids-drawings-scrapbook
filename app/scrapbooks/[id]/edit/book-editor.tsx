"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookPage, Drawing, PageLayout, Scrapbook } from "@/lib/types";
import { LAYOUT_SLOT_COUNT } from "@/lib/layout";
import { newId } from "@/lib/id";
import { PagePreview } from "@/components/PagePreview";

const LAYOUT_OPTIONS: { value: PageLayout; label: string }[] = [
  { value: "single", label: "1" },
  { value: "double", label: "2" },
  { value: "quad", label: "4" },
];

export function BookEditor({
  scrapbook,
  drawings,
}: {
  scrapbook: Scrapbook;
  drawings: Drawing[];
}) {
  const [pages, setPages] = useState<BookPage[]>(
    scrapbook.pages.length > 0
      ? scrapbook.pages
      : [{ id: newId("page"), layout: "single", drawingIds: [] }]
  );
  const [current, setCurrent] = useState(0);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const router = useRouter();

  const drawingById = new Map(drawings.map((d) => [d.id, d]));
  const placedIds = new Set(pages.flatMap((p) => p.drawingIds));
  const tray = drawings.filter((d) => !placedIds.has(d.id));

  const page = pages[current];
  const slotCount = LAYOUT_SLOT_COUNT[page.layout];
  const pageDrawings = page.drawingIds.map((id) => drawingById.get(id));

  function updatePage(index: number, updater: (p: BookPage) => BookPage) {
    setPages((prev) => prev.map((p, i) => (i === index ? updater(p) : p)));
    setMessage("");
  }

  function placeDrawing(drawingId: string) {
    if (page.drawingIds.includes(drawingId)) return;
    if (page.drawingIds.length >= slotCount) {
      setMessage(
        "This page is full — add a page or choose a layout with more slots."
      );
      return;
    }
    updatePage(current, (p) => ({
      ...p,
      drawingIds: [...p.drawingIds, drawingId],
    }));
  }

  function removeFromPage(drawingId: string) {
    updatePage(current, (p) => ({
      ...p,
      drawingIds: p.drawingIds.filter((id) => id !== drawingId),
    }));
  }

  function handleSlotClick(index: number) {
    const drawingId = page.drawingIds[index];
    if (drawingId) removeFromPage(drawingId);
  }

  function setLayout(layout: PageLayout) {
    updatePage(current, (p) => ({
      ...p,
      layout,
      drawingIds: p.drawingIds.slice(0, LAYOUT_SLOT_COUNT[layout]),
    }));
  }

  function addPage() {
    setPages((prev) => [
      ...prev,
      { id: newId("page"), layout: "single", drawingIds: [] },
    ]);
    setCurrent(pages.length);
    setMessage("");
  }

  function deletePage(index: number) {
    if (pages.length === 1) {
      setMessage("A book needs at least one page.");
      return;
    }
    setPages((prev) => prev.filter((_, i) => i !== index));
    setCurrent((c) => (index < c ? c - 1 : Math.min(c, pages.length - 2)));
    setMessage("");
  }

  function movePage(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= pages.length) return;
    setPages((prev) => {
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
    setCurrent(target);
    setMessage("");
  }

  async function save() {
    setSaving(true);
    setMessage("");
    try {
      const res = await fetch(`/api/scrapbooks/${scrapbook.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pages }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to save");
      }
      router.push(`/scrapbooks/${scrapbook.id}`);
      router.refresh();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Failed to save");
      setSaving(false);
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex items-start justify-between mb-6 flex-wrap gap-4">
        <div>
          <Link
            href={`/scrapbooks/${scrapbook.id}`}
            className="text-sm text-blue-600 hover:text-blue-700 mb-2 inline-block"
          >
            &larr; Back to scrapbook
          </Link>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
            Arrange &amp; Preview: {scrapbook.title}
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            This is exactly how your printed book will look. Click a drawing in
            the tray to place it on the current page; click a placed drawing to
            remove it.
          </p>
        </div>
        <button
          onClick={save}
          disabled={saving}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-zinc-300 transition-colors"
        >
          {saving ? "Saving..." : "Save book"}
        </button>
      </div>

      {message && (
        <p className="mb-4 text-sm text-amber-600 dark:text-amber-400">
          {message}
        </p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6">
        <div>
          <div className="mb-3 flex items-center gap-2 flex-wrap">
            <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Page {current + 1} of {pages.length} — drawings per page:
            </span>
            {LAYOUT_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => setLayout(opt.value)}
                className={`px-3 py-1 rounded-lg text-sm border transition-colors ${
                  page.layout === opt.value
                    ? "bg-blue-600 text-white border-blue-600"
                    : "border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:border-blue-500"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="max-w-md mx-auto">
            <PagePreview
              layout={page.layout}
              drawings={pageDrawings}
              onSlotClick={handleSlotClick}
            />
          </div>
        </div>

        <div className="space-y-4">
          <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-4">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-3">
              Pages
            </h2>
            <div className="flex gap-2 overflow-x-auto pb-2">
              {pages.map((p, i) => (
                <div
                  key={p.id}
                  className="flex flex-col items-center gap-1 shrink-0"
                >
                  <button
                    onClick={() => setCurrent(i)}
                    className={`w-16 rounded overflow-hidden border-2 ${
                      i === current
                        ? "border-blue-500"
                        : "border-transparent hover:border-zinc-300"
                    }`}
                    title={`Page ${i + 1}`}
                  >
                    <PagePreview
                      layout={p.layout}
                      drawings={p.drawingIds.map((id) => drawingById.get(id))}
                    />
                  </button>
                  <span className="text-xs text-zinc-500">{i + 1}</span>
                </div>
              ))}
            </div>
            <div className="flex gap-2 mt-3 flex-wrap">
              <button
                onClick={() => movePage(current, -1)}
                disabled={current === 0}
                className="px-2 py-1 text-sm border border-zinc-300 dark:border-zinc-700 rounded disabled:opacity-40"
                title="Move page earlier"
              >
                &larr; Move
              </button>
              <button
                onClick={() => movePage(current, 1)}
                disabled={current === pages.length - 1}
                className="px-2 py-1 text-sm border border-zinc-300 dark:border-zinc-700 rounded disabled:opacity-40"
                title="Move page later"
              >
                Move &rarr;
              </button>
              <button
                onClick={() => deletePage(current)}
                className="px-2 py-1 text-sm border border-red-300 text-red-600 rounded hover:bg-red-50 dark:hover:bg-red-950/20"
              >
                Delete page
              </button>
              <button
                onClick={addPage}
                className="px-2 py-1 text-sm bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 rounded"
              >
                + Add page
              </button>
            </div>
          </div>

          <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-4">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-3">
              Drawing tray ({tray.length})
            </h2>
            {tray.length === 0 ? (
              <p className="text-sm text-zinc-500">All drawings are placed.</p>
            ) : (
              <div className="grid grid-cols-4 gap-2">
                {tray.map((drawing) => (
                  <button
                    key={drawing.id}
                    onClick={() => placeDrawing(drawing.id)}
                    className="rounded overflow-hidden border-2 border-transparent hover:border-blue-500"
                    title={`Place ${drawing.originalName} on page ${current + 1}`}
                  >
                    <img
                      src={drawing.url}
                      alt={drawing.originalName}
                      className="w-full h-16 object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
