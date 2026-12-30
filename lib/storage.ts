import { promises as fs } from "fs";
import path from "path";
import { BookPage, Drawing, PageLayout, Scrapbook } from "./types";
import { getPageSlots } from "./layout";

const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), "data");
const UPLOAD_DIR = path.join(DATA_DIR, "uploads");
const SCRAPBOOKS_FILE = path.join(DATA_DIR, "scrapbooks.json");
const DRAWINGS_FILE = path.join(DATA_DIR, "drawings.json");

async function ensureDirs() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
}

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    const content = await fs.readFile(file, "utf-8");
    return JSON.parse(content);
  } catch {
    return fallback;
  }
}

async function writeJson(file: string, data: unknown) {
  await fs.writeFile(file, JSON.stringify(data, null, 2));
}

function slotItem(drawingId: string, slotIndex = 0, layout: PageLayout = "single") {
  const slot = getPageSlots(layout)[Math.min(slotIndex, getPageSlots(layout).length - 1)];
  return {
    drawingId,
    x: slot.x + slot.w / 2,
    y: slot.y + slot.h / 2,
    w: slot.w,
    h: slot.h,
    rotation: 0,
  };
}

export function normalizePages(scrapbook: Scrapbook): BookPage[] {
  const rawPages = (scrapbook as unknown as { pages?: unknown }).pages;

  if (Array.isArray(rawPages)) {
    if (rawPages.every((p) => p && Array.isArray((p as BookPage).items))) {
      return rawPages as BookPage[];
    }
    // Legacy v3 format: pages with layout + drawingIds
    return rawPages.map((p, idx) => {
      const legacy = p as { id?: string; layout?: PageLayout; drawingIds?: string[] };
      const layout = legacy.layout || "single";
      const drawingIds = Array.isArray(legacy.drawingIds) ? legacy.drawingIds : [];
      return {
        id: typeof legacy.id === "string" && legacy.id ? legacy.id : `page-${idx}`,
        items: drawingIds.map((drawingId, i) => slotItem(drawingId, i, layout)),
      };
    });
  }

  // Oldest format: one drawing per page
  return (scrapbook.drawingIds || []).map((drawingId) => ({
    id: `page-${drawingId}`,
    items: [slotItem(drawingId)],
  }));
}

function syncDrawingIds(scrapbook: Scrapbook, pages: BookPage[]) {
  scrapbook.pages = pages;
  scrapbook.drawingIds = pages.flatMap((p) => p.items.map((i) => i.drawingId));
}

export async function getDrawings(): Promise<Drawing[]> {
  await ensureDirs();
  return readJson<Drawing[]>(DRAWINGS_FILE, []);
}

export async function saveDrawing(drawing: Drawing): Promise<void> {
  await ensureDirs();
  const drawings = await getDrawings();
  drawings.push(drawing);
  await writeJson(DRAWINGS_FILE, drawings);
}

export async function getDrawingById(id: string): Promise<Drawing | undefined> {
  const drawings = await getDrawings();
  return drawings.find((d) => d.id === id);
}

export async function getScrapbooks(): Promise<Scrapbook[]> {
  await ensureDirs();
  return readJson<Scrapbook[]>(SCRAPBOOKS_FILE, []);
}

export async function getScrapbookById(id: string): Promise<Scrapbook | undefined> {
  const scrapbooks = await getScrapbooks();
  const scrapbook = scrapbooks.find((s) => s.id === id);
  if (!scrapbook) return undefined;
  scrapbook.pages = normalizePages(scrapbook);
  return scrapbook;
}

export async function createScrapbook(
  title: string,
  description: string
): Promise<Scrapbook> {
  await ensureDirs();
  const scrapbooks = await getScrapbooks();
  const scrapbook: Scrapbook = {
    id: crypto.randomUUID(),
    title,
    description,
    createdAt: new Date().toISOString(),
    drawingIds: [],
    pages: [],
    includeCover: true,
  };
  scrapbooks.push(scrapbook);
  await writeJson(SCRAPBOOKS_FILE, scrapbooks);
  return scrapbook;
}

export async function saveScrapbookPages(
  scrapbookId: string,
  pages: BookPage[],
  includeCover?: boolean
): Promise<boolean> {
  const scrapbooks = await getScrapbooks();
  const scrapbook = scrapbooks.find((s) => s.id === scrapbookId);
  if (!scrapbook) return false;
  syncDrawingIds(scrapbook, pages);
  if (typeof includeCover === "boolean") {
    scrapbook.includeCover = includeCover;
  }
  await writeJson(SCRAPBOOKS_FILE, scrapbooks);
  return true;
}

export async function addDrawingToScrapbook(
  scrapbookId: string,
  drawingId: string
): Promise<boolean> {
  const scrapbooks = await getScrapbooks();
  const scrapbook = scrapbooks.find((s) => s.id === scrapbookId);
  if (!scrapbook) return false;
  const pages = normalizePages(scrapbook);
  const alreadyPlaced = pages.some((p) =>
    p.items.some((i) => i.drawingId === drawingId)
  );
  if (!alreadyPlaced) {
    pages.push({ id: crypto.randomUUID(), items: [slotItem(drawingId)] });
    syncDrawingIds(scrapbook, pages);
    await writeJson(SCRAPBOOKS_FILE, scrapbooks);
  }
  return true;
}

export async function removeDrawingFromScrapbook(
  scrapbookId: string,
  drawingId: string
): Promise<boolean> {
  const scrapbooks = await getScrapbooks();
  const scrapbook = scrapbooks.find((s) => s.id === scrapbookId);
  if (!scrapbook) return false;
  const pages = normalizePages(scrapbook).map((p) => ({
    ...p,
    items: p.items.filter((i) => i.drawingId !== drawingId),
  }));
  syncDrawingIds(scrapbook, pages);
  await writeJson(SCRAPBOOKS_FILE, scrapbooks);
  return true;
}

export async function saveUploadedFile(
  buffer: Buffer,
  filename: string
): Promise<string> {
  await ensureDirs();
  const filepath = path.join(UPLOAD_DIR, path.basename(filename));
  await fs.writeFile(filepath, buffer);
  return `/api/files/${path.basename(filename)}`;
}

export function getUploadFilePath(filename: string): string {
  return path.join(UPLOAD_DIR, path.basename(filename));
}
