import { NextRequest, NextResponse } from "next/server";
import { saveDrawing, saveUploadedFile } from "@/lib/storage";
import { Drawing } from "@/lib/types";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const files = formData.getAll("files") as File[];

    if (files.length === 0) {
      return NextResponse.json(
        { error: "No files provided" },
        { status: 400 }
      );
    }

    const uploaded: Drawing[] = [];

    for (const file of files) {
      const buffer = Buffer.from(await file.arrayBuffer());
      const ext = file.name.split(".").pop();
      const filename = `${crypto.randomUUID()}.${ext}`;
      const url = await saveUploadedFile(buffer, filename);

      const drawing: Drawing = {
        id: crypto.randomUUID(),
        filename,
        originalName: file.name,
        uploadedAt: new Date().toISOString(),
        url,
      };

      await saveDrawing(drawing);
      uploaded.push(drawing);
    }

    return NextResponse.json({ drawings: uploaded });
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json(
      { error: "Failed to upload files" },
      { status: 500 }
    );
  }
}
