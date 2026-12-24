import Link from "next/link";
import { connection } from "next/server";
import { getScrapbooks, getDrawings } from "@/lib/storage";
import { ScrapbookWithDrawings } from "@/lib/types";

export const instant = false;

async function getScrapbooksWithDrawings(): Promise<ScrapbookWithDrawings[]> {
  await connection();
  const [scrapbooks, drawings] = await Promise.all([
    getScrapbooks(),
    getDrawings(),
  ]);

  return scrapbooks.map((sb) => ({
    ...sb,
    drawings: sb.drawingIds
      .map((id) => drawings.find((d) => d.id === id))
      .filter((d): d is NonNullable<typeof d> => d !== undefined),
  }));
}

export default async function Home() {
  const scrapbooks = await getScrapbooksWithDrawings();

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-100">
          My Scrapbooks
        </h1>
        <Link
          href="/upload"
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          Upload Drawings
        </Link>
      </div>

      {scrapbooks.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-zinc-500 dark:text-zinc-400 mb-4">
            No scrapbooks yet. Create your first one!
          </p>
          <Link
            href="/upload"
            className="inline-block px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Get Started
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {scrapbooks.map((scrapbook) => (
            <Link
              key={scrapbook.id}
              href={`/scrapbooks/${scrapbook.id}`}
              className="block bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden hover:shadow-lg transition-shadow"
            >
              {scrapbook.drawings.length > 0 ? (
                <img
                  src={scrapbook.drawings[0].url}
                  alt={scrapbook.title}
                  className="w-full h-48 object-cover"
                />
              ) : (
                <div className="w-full h-48 bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center">
                  <span className="text-zinc-400">No drawings</span>
                </div>
              )}
              <div className="p-4">
                <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                  {scrapbook.title}
                </h2>
                {scrapbook.description && (
                  <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1 line-clamp-2">
                    {scrapbook.description}
                  </p>
                )}
                <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-2">
                  {scrapbook.drawings.length} drawing
                  {scrapbook.drawings.length !== 1 ? "s" : ""}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
