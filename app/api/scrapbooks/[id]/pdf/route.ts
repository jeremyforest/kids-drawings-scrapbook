import { NextRequest, NextResponse } from "next/server";
import { PDFDocument, PDFFont, StandardFonts, degrees, rgb } from "pdf-lib";
import { promises as fs } from "fs";
import {
  getDrawingById,
  getScrapbookById,
  getUploadFilePath,
} from "@/lib/storage";
import { PAGE_HEIGHT, PAGE_WIDTH } from "@/lib/layout";

const COVER_RGB = rgb(30 / 255, 58 / 255, 138 / 255);

function wrapText(
  text: string,
  font: PDFFont,
  size: number,
  maxWidth: number
): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const test = line ? `${line} ${word}` : word;
    if (line && font.widthOfTextAtSize(test, size) > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

async function drawCover(pdfDoc: PDFDocument, title: string) {
  const page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  page.drawRectangle({
    x: 0,
    y: 0,
    width: PAGE_WIDTH,
    height: PAGE_HEIGHT,
    color: COVER_RGB,
  });
  page.drawRectangle({
    x: 36,
    y: 36,
    width: PAGE_WIDTH - 72,
    height: PAGE_HEIGHT - 72,
    borderColor: rgb(1, 1, 1),
    borderWidth: 1,
  });

  const bold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const regular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const titleSize = 28;
  const lines = wrapText(title, bold, titleSize, PAGE_WIDTH - 120);
  const lineHeight = titleSize * 1.3;
  let y = PAGE_HEIGHT / 2 + ((lines.length - 1) * lineHeight) / 2;

  for (const line of lines) {
    const width = bold.widthOfTextAtSize(line, titleSize);
    page.drawText(line, {
      x: (PAGE_WIDTH - width) / 2,
      y,
      size: titleSize,
      font: bold,
      color: rgb(1, 1, 1),
    });
    y -= lineHeight;
  }

  const subtitle = "A scrapbook of drawings";
  const subtitleWidth = regular.widthOfTextAtSize(subtitle, 14);
  page.drawText(subtitle, {
    x: (PAGE_WIDTH - subtitleWidth) / 2,
    y: y - 24,
    size: 14,
    font: regular,
    color: rgb(0.85, 0.9, 1),
  });
}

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

    if (scrapbook.includeCover !== false) {
      await drawCover(pdfDoc, scrapbook.title);
    }

    for (const bookPage of scrapbook.pages) {
      const pdfPage = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);

      for (const item of bookPage.items) {
        const drawing = await getDrawingById(item.drawingId);
        if (!drawing) continue;

        try {
          const imageBytes = await fs.readFile(
            getUploadFilePath(drawing.filename)
          );
          const image = await pdfDoc.embedPng(imageBytes).catch(() =>
            pdfDoc.embedJpg(imageBytes)
          );

          // Contain-fit the image inside the item box, preserving aspect ratio
          const scale = Math.min(item.w / image.width, item.h / image.height);
          const drawW = image.width * scale;
          const drawH = image.height * scale;

          // pdf-lib rotates around the image's lower-left corner, so compute
          // the offset that makes it rotate around the box center instead.
          // CSS rotation is clockwise in a y-down plane; PDF is CCW in y-up,
          // hence the negated angle.
          const theta = (-item.rotation * Math.PI) / 180;
          const cos = Math.cos(theta);
          const sin = Math.sin(theta);
          const cx = item.x;
          const cy = PAGE_HEIGHT - item.y;
          const x = cx - (drawW / 2) * cos + (drawH / 2) * sin;
          const y = cy - (drawW / 2) * sin - (drawH / 2) * cos;

          pdfPage.drawImage(image, {
            x,
            y,
            width: drawW,
            height: drawH,
            rotate: degrees(-item.rotation),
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
