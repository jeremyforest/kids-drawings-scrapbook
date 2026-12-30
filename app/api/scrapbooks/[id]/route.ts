import { NextRequest, NextResponse } from "next/server";
import {
  addDrawingToScrapbook,
  getDrawingById,
  getDrawings,
  getScrapbookById,
  removeDrawingFromScrapbook,
  saveScrapbookPages,
} from "@/lib/storage";
import { LAYOUT_SLOT_COUNT } from "@/lib/layout";
import { BookPage, PageLayout } from "@/lib/types";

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
    const layouts: PageLayout[] = ["single", "double", "quad"];

    const pages: BookPage[] = body.pages.map((p: Partial<BookPage>) => {
      const layout: PageLayout = layouts.includes(p.layout as PageLayout)
        ? (p.layout as PageLayout)
        : "single";
      const drawingIds = Array.isArray(p.drawingIds)
        ? p.drawingIds
            .filter((drawingId): drawingId is string => typeof drawingId === "string")
            .filter((drawingId) => validDrawingIds.has(drawingId))
            .slice(0, LAYOUT_SLOT_COUNT[layout])
        : [];
      return {
        id: typeof p.id === "string" && p.id ? p.id : crypto.randomUUID(),
        layout,
        drawingIds,
      };
    });

    await saveScrapbookPages(id, pages);
    return NextResponse.json({ success: true, pages });
  } catch (error) {
    console.error("Error saving pages:", error);
    return NextResponse.json(
      { error: "Failed to save pages" },
      { status: 500 }
    );
  }
}
