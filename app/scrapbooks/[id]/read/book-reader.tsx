"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BookPage, Drawing, Scrapbook } from "@/lib/types";
import { BookCover } from "@/components/BookCover";
import { PagePreview } from "@/components/PagePreview";

type View =
  | { type: "cover" }
  | {
      type: "spread";
      leftIndex: number;
      rightIndex: number | null;
    };

export function BookReader({
  scrapbook,
  drawings,
}: {
  scrapbook: Scrapbook;
  drawings: Drawing[];
}) {
  const drawingById = new Map(drawings.map((d) => [d.id, d]));
  const getDrawing = (id: string) => drawingById.get(id);

  const views: View[] = [];
  if (scrapbook.includeCover !== false) views.push({ type: "cover" });
  for (let i = 0; i < scrapbook.pages.length; i += 2) {
    views.push({
      type: "spread",
      leftIndex: i,
      rightIndex: i + 1 < scrapbook.pages.length ? i + 1 : null,
    });
  }

  const [viewIndex, setViewIndex] = useState(0);
  const view =
    views.length > 0 ? views[Math.min(viewIndex, views.length - 1)] : null;

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "ArrowRight") setViewIndex((v) => Math.min(v + 1, views.length - 1));
      if (e.key === "ArrowLeft") setViewIndex((v) => Math.max(v - 1, 0));
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [views.length]);

  if (!view) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <p className="text-zinc-500 mb-4">This book has no pages yet.</p>
        <Link
          href={`/scrapbooks/${scrapbook.id}/edit`}
          className="inline-block px-4 py-2 bg-blue-600 text-white rounded-lg"
        >
          Arrange pages
        </Link>
      </div>
    );
  }

  function counterText(v: View) {
    if (v.type === "cover") return "Cover";
    const left = v.leftIndex + 1;
    const right = v.rightIndex !== null ? v.rightIndex + 1 : null;
    return right
      ? `Pages ${left}–${right} of ${scrapbook.pages.length}`
      : `Page ${left} of ${scrapbook.pages.length}`;
  }

  const navButton =
    "px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg hover:border-blue-500 disabled:opacity-40 text-sm";

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="flex items-start justify-between mb-6 flex-wrap gap-4">
        <div>
          <Link
            href={`/scrapbooks/${scrapbook.id}`}
            className="text-sm text-blue-600 hover:text-blue-700 mb-2 inline-block"
          >
            &larr; Back to scrapbook
          </Link>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
            {scrapbook.title}
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            {counterText(view)} · Use the arrow keys or buttons to turn pages
          </p>
        </div>
        <Link
          href={`/scrapbooks/${scrapbook.id}/edit`}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
        >
          Arrange pages
        </Link>
      </div>

      <div key={viewIndex} className="page-turn">
        {view.type === "cover" ? (
            <div className="max-w-sm mx-auto drop-shadow-2xl">
              <BookCover title={scrapbook.title} />
            </div>
          ) : (
            <div className="flex items-stretch justify-center">
              <SpreadPage
                page={scrapbook.pages[view.leftIndex]}
                pageIndex={view.leftIndex}
                scrapbookId={scrapbook.id}
                getDrawing={getDrawing}
              />
              <div
                className="w-5 shrink-0"
                style={{
                  background:
                    "linear-gradient(to right, rgba(0,0,0,0.02), rgba(0,0,0,0.18), rgba(0,0,0,0.02))",
                }}
              />
              {view.rightIndex !== null ? (
                <SpreadPage
                  page={scrapbook.pages[view.rightIndex]}
                  pageIndex={view.rightIndex}
                  scrapbookId={scrapbook.id}
                  getDrawing={getDrawing}
                />
              ) : (
                <div className="flex-1 max-w-sm" />
              )}
            </div>
        )}
      </div>

      <div className="mt-6 flex items-center justify-center gap-4">
        <button
          onClick={() => setViewIndex((v) => Math.max(v - 1, 0))}
          disabled={viewIndex === 0}
          className={navButton}
        >
          &larr; Previous
        </button>
        <span className="text-sm text-zinc-500">
          {viewIndex + 1} / {views.length}
        </span>
        <button
          onClick={() => setViewIndex((v) => Math.min(v + 1, views.length - 1))}
          disabled={viewIndex >= views.length - 1}
          className={navButton}
        >
          Next &rarr;
        </button>
      </div>
    </div>
  );
}

function SpreadPage({
  page,
  pageIndex,
  scrapbookId,
  getDrawing,
}: {
  page: BookPage;
  pageIndex: number;
  scrapbookId: string;
  getDrawing: (id: string) => Drawing | undefined;
}) {
  return (
    <Link
      href={`/scrapbooks/${scrapbookId}/edit?page=${pageIndex}`}
      className="flex-1 max-w-sm block drop-shadow-lg hover:drop-shadow-xl transition-shadow"
      title="Click to edit this page"
    >
      <PagePreview page={page} getDrawing={getDrawing} />
    </Link>
  );
}
