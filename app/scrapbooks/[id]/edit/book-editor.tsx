"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookPage, Drawing, PlacedItem, Scrapbook } from "@/lib/types";
import { PAGE_HEIGHT, PAGE_WIDTH, getPageSlots } from "@/lib/layout";
import { newId } from "@/lib/id";
import { InteractivePage } from "@/components/InteractivePage";
import { PagePreview } from "@/components/PagePreview";

const imageSizeCache = new Map<string, Promise<{ w: number; h: number }>>();

function getImageSize(url: string): Promise<{ w: number; h: number }> {
  if (!imageSizeCache.has(url)) {
    imageSizeCache.set(
      url,
      new Promise((resolve) => {
        const img = new Image();
        img.onload = () =>
          resolve({ w: img.naturalWidth || 4, h: img.naturalHeight || 3 });
        img.onerror = () => resolve({ w: 4, h: 3 });
        img.src = url;
      })
    );
  }
  return imageSizeCache.get(url)!;
}

export function BookEditor({
  scrapbook,
  drawings,
  initialPage = 0,
}: {
  scrapbook: Scrapbook;
  drawings: Drawing[];
  initialPage?: number;
}) {
  const [pages, setPages] = useState<BookPage[]>(
    scrapbook.pages.length > 0
      ? scrapbook.pages
      : [{ id: newId("page"), items: [] }]
  );
  const [current, setCurrent] = useState(() =>
    Math.min(Math.max(initialPage, 0), pages.length - 1)
  );
  const [selected, setSelected] = useState<number | null>(null);
  const [includeCover, setIncludeCover] = useState(
    scrapbook.includeCover !== false
  );
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const router = useRouter();

  const drawingById = new Map(drawings.map((d) => [d.id, d]));
  const getDrawing = (id: string) => drawingById.get(id);
  const placedIds = new Set(
    pages.flatMap((p) => p.items.map((i) => i.drawingId))
  );
  const tray = drawings.filter((d) => !placedIds.has(d.id));

  const page = pages[current];
  const spreadStart = current - (current % 2);

  function goToSpread(offset: number) {
    const target = spreadStart + offset;
    if (target < 0 || target >= pages.length) return;
    setCurrent(target);
    setSelected(null);
  }

  function renderPageSlot(index: number) {
    const slotPage = pages[index];
    if (!slotPage) {
      return (
        <div
          className="flex-1 max-w-sm border-2 border-dashed border-zinc-200 flex items-center justify-center text-zinc-300"
          style={{ aspectRatio: `${PAGE_WIDTH} / ${PAGE_HEIGHT}` }}
        >
          &mdash;
        </div>
      );
    }
    if (index === current) {
      return (
        <div className="flex-1 max-w-sm">
          <InteractivePage
            page={slotPage}
            getDrawing={getDrawing}
            selected={selected}
            onSelect={setSelected}
            onChange={updateItems}
          />
        </div>
      );
    }
    return (
      <button
        onClick={() => {
          setCurrent(index);
          setSelected(null);
        }}
        className="flex-1 max-w-sm text-left"
        title="Click to edit this page"
      >
        <PagePreview page={slotPage} getDrawing={getDrawing} />
      </button>
    );
  }

  function updatePage(index: number, updater: (p: BookPage) => BookPage) {
    setPages((prev) => prev.map((p, i) => (i === index ? updater(p) : p)));
    setMessage("");
  }

  function updateItems(items: PlacedItem[]) {
    updatePage(current, (p) => ({ ...p, items }));
  }

  async function placeDrawing(drawing: Drawing) {
    const size = await getImageSize(drawing.url);
    const content = getPageSlots("single")[0];
    const scale = Math.min(
      (content.w * 0.7) / size.w,
      (content.h * 0.7) / size.h
    );
    const item: PlacedItem = {
      drawingId: drawing.id,
      x: PAGE_WIDTH / 2,
      y: PAGE_HEIGHT / 2,
      w: size.w * scale,
      h: size.h * scale,
      rotation: 0,
    };
    setSelected(page.items.length);
    updatePage(current, (p) => ({ ...p, items: [...p.items, item] }));
  }

  function updateSelected(updater: (item: PlacedItem) => PlacedItem) {
    if (selected === null) return;
    updateItems(
      page.items.map((item, i) => (i === selected ? updater(item) : item))
    );
  }

  function deleteSelected() {
    if (selected === null) return;
    updateItems(page.items.filter((_, i) => i !== selected));
    setSelected(null);
  }

  function bringToFront() {
    if (selected === null) return;
    const item = page.items[selected];
    updateItems([...page.items.filter((_, i) => i !== selected), item]);
    setSelected(page.items.length - 1);
  }

  function sendToBack() {
    if (selected === null) return;
    const item = page.items[selected];
    updateItems([item, ...page.items.filter((_, i) => i !== selected)]);
    setSelected(0);
  }

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA") return;
      if ((e.key === "Delete" || e.key === "Backspace") && selected !== null) {
        e.preventDefault();
        deleteSelected();
      }
      if (e.key === "Escape") setSelected(null);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  function addPage() {
    setPages((prev) => [...prev, { id: newId("page"), items: [] }]);
    setCurrent(pages.length);
    setSelected(null);
    setMessage("");
  }

  function deletePage(index: number) {
    if (pages.length === 1) {
      setMessage("A book needs at least one page.");
      return;
    }
    setPages((prev) => prev.filter((_, i) => i !== index));
    setCurrent((c) => (index < c ? c - 1 : Math.min(c, pages.length - 2)));
    setSelected(null);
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
    setSelected(null);
    setMessage("");
  }

  async function save() {
    setSaving(true);
    setMessage("");
    try {
      const res = await fetch(`/api/scrapbooks/${scrapbook.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pages, includeCover }),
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

  const toolButton =
    "px-2 py-1 text-sm border border-zinc-300 dark:border-zinc-700 rounded hover:border-blue-500 disabled:opacity-40";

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
            Click a tray drawing to place it, then drag to move, use the corner
            handle to resize and the top handle to rotate. Del removes a selected
            drawing.
          </p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <button
            onClick={save}
            disabled={saving}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-zinc-300 transition-colors"
          >
            {saving ? "Saving..." : "Save book"}
          </button>
          <label className="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-300 cursor-pointer">
            <input
              type="checkbox"
              checked={includeCover}
              onChange={(e) => setIncludeCover(e.target.checked)}
            />
            Include cover in PDF
          </label>
          <Link
            href={`/scrapbooks/${scrapbook.id}/read`}
            className="text-sm text-blue-600 hover:text-blue-700"
          >
            Read book &rarr;
          </Link>
        </div>
      </div>

      {message && (
        <p className="mb-4 text-sm text-amber-600 dark:text-amber-400">
          {message}
        </p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6">
        <div>
          <div className="mb-3 flex items-center gap-2 flex-wrap min-h-8">
            <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Page {current + 1} of {pages.length}
            </span>
            {selected !== null && page.items[selected] && (
              <>
                <span className="text-zinc-300">|</span>
                <button
                  onClick={() =>
                    updateSelected((item) => ({
                      ...item,
                      rotation: item.rotation - 90,
                    }))
                  }
                  className={toolButton}
                >
                  ⟲ -90°
                </button>
                <button
                  onClick={() =>
                    updateSelected((item) => ({
                      ...item,
                      rotation: item.rotation + 90,
                    }))
                  }
                  className={toolButton}
                >
                  ⟳ +90°
                </button>
                <button onClick={bringToFront} className={toolButton}>
                  To front
                </button>
                <button onClick={sendToBack} className={toolButton}>
                  To back
                </button>
                <button
                  onClick={deleteSelected}
                  className="px-2 py-1 text-sm border border-red-300 text-red-600 rounded hover:bg-red-50 dark:hover:bg-red-950/20"
                >
                  Delete
                </button>
                <span className="text-xs text-zinc-400">
                  {Math.round(page.items[selected].rotation)}° ·{" "}
                  {Math.round(page.items[selected].w)}×
                  {Math.round(page.items[selected].h)} pt
                </span>
              </>
            )}
          </div>

          <div className="mb-3 flex items-center gap-2">
            <button
              onClick={() => goToSpread(-2)}
              disabled={spreadStart === 0}
              className={toolButton}
            >
              &laquo; Prev spread
            </button>
            <button
              onClick={() => goToSpread(2)}
              disabled={spreadStart + 2 >= pages.length}
              className={toolButton}
            >
              Next spread &raquo;
            </button>
          </div>
          <div className="flex items-stretch justify-center">
            {renderPageSlot(spreadStart)}
            <div
              className="w-5 shrink-0"
              style={{
                background:
                  "linear-gradient(to right, rgba(0,0,0,0.02), rgba(0,0,0,0.18), rgba(0,0,0,0.02))",
              }}
            />
            {renderPageSlot(spreadStart + 1)}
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
                    onClick={() => {
                      setCurrent(i);
                      setSelected(null);
                    }}
                    className={`w-16 rounded overflow-hidden border-2 ${
                      i === current
                        ? "border-blue-500"
                        : "border-transparent hover:border-zinc-300"
                    }`}
                    title={`Page ${i + 1}`}
                  >
                    <PagePreview page={p} getDrawing={getDrawing} />
                  </button>
                  <span className="text-xs text-zinc-500">{i + 1}</span>
                </div>
              ))}
            </div>
            <div className="flex gap-2 mt-3 flex-wrap">
              <button
                onClick={() => movePage(current, -1)}
                disabled={current === 0}
                className={toolButton}
                title="Move page earlier"
              >
                &larr; Move
              </button>
              <button
                onClick={() => movePage(current, 1)}
                disabled={current === pages.length - 1}
                className={toolButton}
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
                    onClick={() => placeDrawing(drawing)}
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
