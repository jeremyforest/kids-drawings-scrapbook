import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getDrawings, getScrapbookById } from "@/lib/storage";
import { BookEditor } from "./book-editor";

export const instant = false;

export default async function EditScrapbookPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const scrapbook = await getScrapbookById(id);

  if (!scrapbook) notFound();

  const drawings = await getDrawings();

  return <BookEditor scrapbook={scrapbook} drawings={drawings} />;
}
