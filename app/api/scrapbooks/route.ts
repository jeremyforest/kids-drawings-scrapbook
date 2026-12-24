import { NextRequest, NextResponse } from "next/server";
import {
  createScrapbook,
  getDrawings,
  getScrapbooks,
} from "@/lib/storage";
import { ScrapbookWithDrawings } from "@/lib/types";

export async function GET() {
  try {
    const [scrapbooks, drawings] = await Promise.all([
      getScrapbooks(),
      getDrawings(),
    ]);

    const withDrawings: ScrapbookWithDrawings[] = scrapbooks.map((sb) => ({
      ...sb,
      drawings: sb.drawingIds
        .map((id) => drawings.find((d) => d.id === id))
        .filter((d): d is NonNullable<typeof d> => d !== undefined),
    }));

    return NextResponse.json({ scrapbooks: withDrawings });
  } catch (error) {
    console.error("Error fetching scrapbooks:", error);
    return NextResponse.json(
      { error: "Failed to fetch scrapbooks" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { title, description } = body;

    if (!title) {
      return NextResponse.json(
        { error: "Title is required" },
        { status: 400 }
      );
    }

    const scrapbook = await createScrapbook(title, description || "");
    return NextResponse.json({ scrapbook }, { status: 201 });
  } catch (error) {
    console.error("Error creating scrapbook:", error);
    return NextResponse.json(
      { error: "Failed to create scrapbook" },
      { status: 500 }
    );
  }
}
