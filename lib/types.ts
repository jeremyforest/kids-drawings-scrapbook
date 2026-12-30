export interface Drawing {
  id: string;
  filename: string;
  originalName: string;
  uploadedAt: string;
  url: string;
}

export type PageLayout = "single" | "double" | "quad";

export interface PlacedItem {
  drawingId: string;
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number;
}

export interface BookPage {
  id: string;
  items: PlacedItem[];
}

export interface Scrapbook {
  id: string;
  title: string;
  description: string;
  createdAt: string;
  drawingIds: string[];
  pages: BookPage[];
  includeCover?: boolean;
}

export interface ScrapbookWithDrawings extends Scrapbook {
  drawings: Drawing[];
}
