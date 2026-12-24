export interface Drawing {
  id: string;
  filename: string;
  originalName: string;
  uploadedAt: string;
  url: string;
}

export interface Scrapbook {
  id: string;
  title: string;
  description: string;
  createdAt: string;
  drawingIds: string[];
}

export interface ScrapbookWithDrawings extends Scrapbook {
  drawings: Drawing[];
}
