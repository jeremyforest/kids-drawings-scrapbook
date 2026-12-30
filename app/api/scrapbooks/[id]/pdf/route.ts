import { NextRequest, NextResponse } from "next/server";
import { PDFDocument } from "pdf-lib";
import { promises as fs } from "fs";
import {
  getDrawingById,
  getScrapbookById,
  getUploadFilePath,
} from "@/lib/storage";
import {
  PAGE_HEIGHT,
  PAGE_WIDTH,
  getPageSlots,
} from "@/lib/layout";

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

    if (scrapbook.drawingIds.length === 0) {
      return NextResponse.json(
        { error: "Scrapbook has no drawings" },
        { status: 400 }
      );
    }

    const pdfDoc = await PDFDocument.create();
    const pages = scrapbook.pages.length > 0 ? scrapbook.pages : [
      { id: "default", layout: "single" as const, drawingIds: scrapbook.drawingIds },
    ];

    for (const bookPage of pages) {
      const pdfPage = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
      const slots = getPageSlots(bookPage.layout);

      for (let i = 0; i < bookPage.drawingIds.length && i < slots.length; i++) {
        const drawing = await getDrawingById(bookPage.drawingIds[i]);
        if (!drawing) continue;

        try {
          const imageBytes = await fs.readFile(
            getUploadFilePath(drawing.filename)
          );
          const image = await pdfDoc.embedPng(imageBytes).catch(() =>
            pdfDoc.embedJpg(imageBytes)
          );

          const slot = slots[i];
          const scale = Math.min(
            slot.w / image.width,
            slot.h / image.height
          );
          const drawW = image.width * scale;
          const drawH = image.height * scale;
          const x = slot.x + (slot.w - drawW) / 2;
          const yFromTop = slot.y + (slot.h - drawH) / 2;

          pdfPage.drawImage(image, {
            x,
            y: PAGE_HEIGHT - yFromTop - drawH,
            width: drawW,
            height: drawH,
          });
        } catch (err) {
          console.error(`Failed to embed image ${drawing.id}:`, err);
        }
      }
    }

    const pdfBytes = await pdfDoc.save();
    const uint8Array = new Uint8Array(pdfBytes);

    return new NextResponse(uint8Array, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${scrapbook.title.replace(/[^a-z0-9]/gi, "-").toLowerCase()}.pdf"`,
      },
    });
  } catch (error) {
    console.error("Error generating PDF:", error);
    return NextResponse.json(
      { error: "Failed to generate PDF" },
      { status: 500 }
    );
  }
}
