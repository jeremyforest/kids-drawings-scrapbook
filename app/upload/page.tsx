"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function UploadPage() {
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [scrapbookTitle, setScrapbookTitle] = useState("");
  const [scrapbookDescription, setScrapbookDescription] = useState("");
  const [createScrapbook, setCreateScrapbook] = useState(true);
  const router = useRouter();

  function addFiles(selected: File[]) {
    if (selected.length === 0) return;
    setError("");
    setFiles(selected);
    setPreviews(selected.map((f) => URL.createObjectURL(f)));
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    addFiles(Array.from(e.target.files || []));
    e.target.value = "";
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setIsDragging(false);
    addFiles(Array.from(e.dataTransfer.files || []));
  }

  async function handleUpload() {
    if (files.length === 0) return;
    setUploading(true);
    setError("");

    try {
      const formData = new FormData();
      files.forEach((file) => formData.append("files", file));

      const uploadRes = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const uploadData = await uploadRes.json().catch(() => ({}));
      if (!uploadRes.ok) {
        throw new Error(uploadData.error || "Upload failed");
      }
      const { drawings } = uploadData;

      if (createScrapbook && scrapbookTitle.trim()) {
        const sbRes = await fetch("/api/scrapbooks", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: scrapbookTitle.trim(),
            description: scrapbookDescription,
          }),
        });

        if (sbRes.ok) {
          const { scrapbook } = await sbRes.json();

          for (const drawing of drawings) {
            await fetch(`/api/scrapbooks/${scrapbook.id}`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ drawingId: drawing.id }),
            });
          }

          router.push(`/scrapbooks/${scrapbook.id}`);
          return;
        }
      }

      router.push("/");
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-100 mb-8">
        Upload Drawings
      </h1>

      <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-6">
        <label
          htmlFor="drawing-files"
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`block border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
            isDragging
              ? "border-blue-500 bg-blue-50 dark:bg-blue-950/20"
              : "border-zinc-300 dark:border-zinc-700 hover:border-blue-500"
          }`}
        >
          <svg
            className="mx-auto h-12 w-12 text-zinc-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"
            />
          </svg>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            Click to select drawings or drag and drop
          </p>
          <p className="mt-1 text-xs text-zinc-400">
            PNG, JPG, WebP, GIF up to 50MB each
          </p>
        </label>
        <input
          id="drawing-files"
          type="file"
          multiple
          accept="image/png,image/jpeg,image/webp,image/gif"
          onChange={handleFileChange}
          className="sr-only"
        />

        {previews.length > 0 && (
          <div className="mt-6">
            <h3 className="text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-3">
              Selected ({files.length})
            </h3>
            <div className="grid grid-cols-4 gap-2">
              {previews.map((preview, i) => (
                <img
                  key={i}
                  src={preview}
                  alt={`Preview ${i + 1}`}
                  className="w-full h-20 object-cover rounded"
                />
              ))}
            </div>
          </div>
        )}

        {error && (
          <p className="mt-4 text-sm text-red-600 dark:text-red-400">{error}</p>
        )}

        <div className="mt-6 space-y-4">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={createScrapbook}
              onChange={(e) => setCreateScrapbook(e.target.checked)}
              className="rounded"
            />
            <span className="text-sm text-zinc-700 dark:text-zinc-300">
              Create a scrapbook with these drawings
            </span>
          </label>

          {createScrapbook && (
            <div className="space-y-3 pl-6">
              <input
                type="text"
                value={scrapbookTitle}
                onChange={(e) => setScrapbookTitle(e.target.value)}
                placeholder="Scrapbook title"
                className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100"
              />
              <textarea
                value={scrapbookDescription}
                onChange={(e) => setScrapbookDescription(e.target.value)}
                placeholder="Description (optional)"
                rows={2}
                className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100"
              />
            </div>
          )}
        </div>

        <button
          onClick={handleUpload}
          disabled={files.length === 0 || uploading}
          className="mt-6 w-full px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-zinc-300 disabled:cursor-not-allowed transition-colors"
        >
          {uploading
            ? "Uploading..."
            : `Upload ${files.length || ""} Drawing${files.length !== 1 ? "s" : ""}`}
        </button>
      </div>
    </div>
  );
}
