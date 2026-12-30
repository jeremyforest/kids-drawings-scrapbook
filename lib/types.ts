export interface Drawing {
  id: string;
  filename: string;
  originalName: string;
  uploadedAt: string;
  url: string;
}

export type PageLayout = "single" | "double" | "quad";

export interface BookPage {
  id: string;
  layout: PageLayout;
  drawingIds: string[];
}

export interface Scrapbook {
  id: string;
  title: string;
  description: string;
  createdAt: string;
  drawingIds: string[];
  pages: BookPage[];
}

export interface ScrapbookWithDrawings extends Scrapbook {
  drawings: Drawing[];
}
