import Link from "next/link";

export default function NotFound() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-16 text-center">
      <h1 className="text-4xl font-bold text-zinc-900 dark:text-zinc-100 mb-4">
        404
      </h1>
      <p className="text-zinc-500 dark:text-zinc-400 mb-8">
        This page could not be found.
      </p>
      <Link
        href="/"
        className="inline-block px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
      >
        Back to Gallery
      </Link>
    </div>
  );
}
