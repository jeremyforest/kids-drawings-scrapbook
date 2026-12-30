import { NextRequest, NextResponse } from "next/server";
import {
  addDrawingToScrapbook,
  getDrawingById,
  getDrawings,
  getScrapbookById,
  removeDrawingFromScrapbook,
  saveScrapbookPages,
} from "@/lib/storage";
import { PAGE_HEIGHT, PAGE_WIDTH } from "@/lib/layout";
import { BookPage } from "@/lib/types";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const scrapbook = await getScrapbookById(id);

    if (!scrapbook) {
      return NextResponse.json(
        { error: "Scrapbook not found" },
        { status: 404 }
      );
    }

    const drawings = (
      await Promise.all(
        scrapbook.drawingIds.map((drawingId) => getDrawingById(drawingId))
      )
    ).filter((d): d is NonNullable<typeof d> => d !== undefined);

    return NextResponse.json({ scrapbook: { ...scrapbook, drawings } });
  } catch (error) {
    console.error("Error fetching scrapbook:", error);
    return NextResponse.json(
      { error: "Failed to fetch scrapbook" },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { drawingId, action } = body;

    if (!drawingId) {
      return NextResponse.json(
        { error: "drawingId is required" },
        { status: 400 }
      );
    }

    const drawing = await getDrawingById(drawingId);
    if (!drawing) {
      return NextResponse.json(
        { error: "Drawing not found" },
        { status: 404 }
      );
    }

    const scrapbook = await getScrapbookById(id);
    if (!scrapbook) {
      return NextResponse.json(
        { error: "Scrapbook not found" },
        { status: 404 }
      );
    }

    if (action === "remove") {
      await removeDrawingFromScrapbook(id, drawingId);
    } else {
      await addDrawingToScrapbook(id, drawingId);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error updating scrapbook:", error);
    return NextResponse.json(
      { error: "Failed to update scrapbook" },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const scrapbook = await getScrapbookById(id);
    if (!scrapbook) {
      return NextResponse.json(
        { error: "Scrapbook not found" },
        { status: 404 }
      );
    }

    const body = await request.json();
    if (!Array.isArray(body.pages)) {
      return NextResponse.json(
        { error: "pages must be an array" },
        { status: 400 }
      );
    }

    const validDrawingIds = new Set((await getDrawings()).map((d) => d.id));

    const num = (v: unknown, fallback: number) =>
      typeof v === "number" && Number.isFinite(v) ? v : fallback;
    const clamp = (v: number, min: number, max: number) =>
      Math.min(max, Math.max(min, v));

    const pages: BookPage[] = body.pages.map((p: Partial<BookPage>) => ({
      id: typeof p.id === "string" && p.id ? p.id : crypto.randomUUID(),
      items: (Array.isArray(p.items) ? p.items : [])
        .slice(0, 100)
        .map((item) => ({
          drawingId: String(item.drawingId),
          x: clamp(num(item.x, PAGE_WIDTH / 2), -PAGE_WIDTH, PAGE_WIDTH * 2),
          y: clamp(num(item.y, PAGE_HEIGHT / 2), -PAGE_HEIGHT, PAGE_HEIGHT * 2),
          w: clamp(num(item.w, 100), 10, PAGE_WIDTH * 2),
          h: clamp(num(item.h, 100), 10, PAGE_HEIGHT * 2),
          rotation: clamp(num(item.rotation, 0), -3600, 3600),
        }))
        .filter((item) => validDrawingIds.has(item.drawingId)),
    }));

    const includeCover =
      typeof body.includeCover === "boolean" ? body.includeCover : undefined;

    await saveScrapbookPages(id, pages, includeCover);
    return NextResponse.json({ success: true, pages });
  } catch (error) {
    console.error("Error saving pages:", error);
    return NextResponse.json(
      { error: "Failed to save pages" },
      { status: 500 }
    );
  }
}
