import { NextRequest, NextResponse } from "next/server";
import { PDFDocument } from "pdf-lib";
import path from "path";
import { promises as fs } from "fs";
import { getDrawingById, getScrapbookById } from "@/lib/storage";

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

    // Standard photo book page size: 8.5x11 inches at 72 DPI = 612x792 points
    const pageWidth = 612;
    const pageHeight = 792;
    const margin = 36;

    for (const drawingId of scrapbook.drawingIds) {
      const drawing = await getDrawingById(drawingId);
      if (!drawing) continue;

      const imagePath = path.join(
        process.cwd(),
        "public",
        drawing.url.replace("/uploads/", "uploads/")
      );

      try {
        const imageBytes = await fs.readFile(imagePath);
        const image = await pdfDoc.embedPng(imageBytes).catch(async () => {
          return pdfDoc.embedJpg(imageBytes);
        });

        const page = pdfDoc.addPage([pageWidth, pageHeight]);

        // Calculate image dimensions to fit within margins while preserving aspect ratio
        const maxWidth = pageWidth - margin * 2;
        const maxHeight = pageHeight - margin * 2;
        const scale = Math.min(
          maxWidth / image.width,
          maxHeight / image.height,
          1
        );
        const scaledWidth = image.width * scale;
        const scaledHeight = image.height * scale;
        const x = (pageWidth - scaledWidth) / 2;
        const y = (pageHeight - scaledHeight) / 2;

        page.drawImage(image, {
          x,
          y,
          width: scaledWidth,
          height: scaledHeight,
        });
      } catch (err) {
        console.error(`Failed to embed image ${drawingId}:`, err);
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
