import { NextRequest, NextResponse } from "next/server";
import {
  addDrawingToScrapbook,
  getDrawingById,
  getScrapbookById,
  removeDrawingFromScrapbook,
} from "@/lib/storage";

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
