import { PageLayout } from "./types";

export const PAGE_WIDTH = 612;
export const PAGE_HEIGHT = 792;
export const PAGE_MARGIN = 36;
export const SLOT_GAP = 18;

export interface SlotRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const LAYOUT_SLOT_COUNT: Record<PageLayout, number> = {
  single: 1,
  double: 2,
  quad: 4,
};

export function getPageSlots(layout: PageLayout): SlotRect[] {
  const contentW = PAGE_WIDTH - PAGE_MARGIN * 2;
  const contentH = PAGE_HEIGHT - PAGE_MARGIN * 2;

  if (layout === "double") {
    const w = (contentW - SLOT_GAP) / 2;
    return [
      { x: PAGE_MARGIN, y: PAGE_MARGIN, w, h: contentH },
      { x: PAGE_MARGIN + w + SLOT_GAP, y: PAGE_MARGIN, w, h: contentH },
    ];
  }

  if (layout === "quad") {
    const w = (contentW - SLOT_GAP) / 2;
    const h = (contentH - SLOT_GAP) / 2;
    return [
      { x: PAGE_MARGIN, y: PAGE_MARGIN, w, h },
      { x: PAGE_MARGIN + w + SLOT_GAP, y: PAGE_MARGIN, w, h },
      { x: PAGE_MARGIN, y: PAGE_MARGIN + h + SLOT_GAP, w, h },
      { x: PAGE_MARGIN + w + SLOT_GAP, y: PAGE_MARGIN + h + SLOT_GAP, w, h },
    ];
  }

  return [{ x: PAGE_MARGIN, y: PAGE_MARGIN, w: contentW, h: contentH }];
}
