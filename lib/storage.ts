import { promises as fs } from "fs";
import path from "path";
import { Drawing, Scrapbook } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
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
  return scrapbooks.find((s) => s.id === id);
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
  };
  scrapbooks.push(scrapbook);
  await writeJson(SCRAPBOOKS_FILE, scrapbooks);
  return scrapbook;
}

export async function addDrawingToScrapbook(
  scrapbookId: string,
  drawingId: string
): Promise<boolean> {
  const scrapbooks = await getScrapbooks();
  const scrapbook = scrapbooks.find((s) => s.id === scrapbookId);
  if (!scrapbook) return false;
  if (!scrapbook.drawingIds.includes(drawingId)) {
    scrapbook.drawingIds.push(drawingId);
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
  scrapbook.drawingIds = scrapbook.drawingIds.filter((id) => id !== drawingId);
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
