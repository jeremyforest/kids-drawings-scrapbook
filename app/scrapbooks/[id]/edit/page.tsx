import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getDrawings, getScrapbookById } from "@/lib/storage";
import { BookEditor } from "./book-editor";

export const instant = false;

export default async function EditScrapbookPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  await connection();
  const { id } = await params;
  const { page } = await searchParams;
  const scrapbook = await getScrapbookById(id);

  if (!scrapbook) notFound();

  const drawings = await getDrawings();
  const initialPage = page ? parseInt(page, 10) || 0 : 0;

  return (
    <BookEditor
      scrapbook={scrapbook}
      drawings={drawings}
      initialPage={initialPage}
    />
  );
}
