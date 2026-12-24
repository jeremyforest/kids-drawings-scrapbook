import { NextResponse } from "next/server";
import { getDrawings } from "@/lib/storage";

export async function GET() {
  try {
    const drawings = await getDrawings();
    return NextResponse.json({ drawings });
  } catch (error) {
    console.error("Error fetching drawings:", error);
    return NextResponse.json(
      { error: "Failed to fetch drawings" },
      { status: 500 }
    );
  }
}
