import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import {
  getDrawingById,
  getDrawings,
  getScrapbookById,
} from "@/lib/storage";
import { Drawing, ScrapbookWithDrawings } from "@/lib/types";
import { AddDrawingForm } from "./add-drawing-form";
import { RemoveDrawingButton } from "./remove-drawing-button";

export const instant = false;

async function getScrapbookData(
  id: string
): Promise<ScrapbookWithDrawings | null> {
  await connection();
  const scrapbook = await getScrapbookById(id);
  if (!scrapbook) return null;

  const drawings = (
    await Promise.all(
      scrapbook.drawingIds.map((drawingId) => getDrawingById(drawingId))
    )
  ).filter((d): d is NonNullable<typeof d> => d !== undefined);

  return { ...scrapbook, drawings };
}

export default async function ScrapbookPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const scrapbook = await getScrapbookData(id);

  if (!scrapbook) notFound();

  const allDrawings = await getDrawings();
  const availableDrawings = allDrawings.filter(
    (d) => !scrapbook.drawingIds.includes(d.id)
  );

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex items-start justify-between mb-8">
        <div>
          <Link
            href="/"
            className="text-sm text-blue-600 hover:text-blue-700 mb-2 inline-block"
          >
            &larr; Back to gallery
          </Link>
          <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-100">
            {scrapbook.title}
          </h1>
          {scrapbook.description && (
            <p className="text-zinc-500 dark:text-zinc-400 mt-1">
              {scrapbook.description}
            </p>
          )}
        </div>
        <div className="flex gap-2 flex-wrap">
          <Link
            href={`/scrapbooks/${scrapbook.id}/read`}
            className="px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg hover:border-blue-500 transition-colors"
          >
            Read book
          </Link>
          <Link
            href={`/scrapbooks/${scrapbook.id}/edit`}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Arrange &amp; Preview
          </Link>
          <a
            href={`/api/scrapbooks/${scrapbook.id}/pdf`}
            download
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2"
          >
          <svg
            className="w-4 h-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
          Download PDF
          </a>
        </div>
      </div>

      {scrapbook.drawings.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800">
          <p className="text-zinc-500 dark:text-zinc-400 mb-4">
            This scrapbook is empty. Add some drawings!
          </p>
          <Link
            href="/upload"
            className="inline-block px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Upload Drawings
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-8">
          {scrapbook.drawings.map((drawing) => (
            <div
              key={drawing.id}
              className="relative group bg-white dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800 overflow-hidden"
            >
              <img
                src={drawing.url}
                alt={drawing.originalName}
                className="w-full h-48 object-cover"
              />
              <RemoveDrawingButton
                scrapbookId={scrapbook.id}
                drawingId={drawing.id}
              />
              <p className="p-2 text-xs text-zinc-500 dark:text-zinc-400 truncate">
                {drawing.originalName}
              </p>
            </div>
          ))}
        </div>
      )}

      {availableDrawings.length > 0 && (
        <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-6">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4">
            Add Drawings
          </h2>
          <AddDrawingForm
            scrapbookId={scrapbook.id}
            availableDrawings={availableDrawings}
          />
        </div>
      )}
    </div>
  );
}
