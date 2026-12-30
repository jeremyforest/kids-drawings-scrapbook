import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getDrawings, getScrapbookById } from "@/lib/storage";
import { BookReader } from "./book-reader";

export const instant = false;

export default async function ReadScrapbookPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const scrapbook = await getScrapbookById(id);

  if (!scrapbook) notFound();

  const drawings = await getDrawings();

  return <BookReader scrapbook={scrapbook} drawings={drawings} />;
}
