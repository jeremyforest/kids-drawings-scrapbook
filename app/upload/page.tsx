"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";

export default function UploadPage() {
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [scrapbookTitle, setScrapbookTitle] = useState("");
  const [scrapbookDescription, setScrapbookDescription] = useState("");
  const [createScrapbook, setCreateScrapbook] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(e.target.files || []);
    setFiles(selected);
    setPreviews(selected.map((f) => URL.createObjectURL(f)));
  }

  async function handleUpload() {
    if (files.length === 0) return;
    setUploading(true);

    try {
      // Upload files
      const formData = new FormData();
      files.forEach((file) => formData.append("files", file));

      const uploadRes = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (!uploadRes.ok) throw new Error("Upload failed");
      const { drawings } = await uploadRes.json();

      // Create scrapbook if requested
      if (createScrapbook && scrapbookTitle) {
        const sbRes = await fetch("/api/scrapbooks", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: scrapbookTitle,
            description: scrapbookDescription,
          }),
        });

        if (sbRes.ok) {
          const { scrapbook } = await sbRes.json();

          // Add drawings to scrapbook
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
      alert("Upload failed. Please try again.");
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
        <div
          onClick={() => fileInputRef.current?.click()}
          className="border-2 border-dashed border-zinc-300 dark:border-zinc-700 rounded-lg p-8 text-center cursor-pointer hover:border-blue-500 transition-colors"
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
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
            PNG, JPG up to 50MB each
          </p>
        </div>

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
          {uploading ? "Uploading..." : `Upload ${files.length || ""} Drawing${files.length !== 1 ? "s" : ""}`}
        </button>
      </div>
    </div>
  );
}
