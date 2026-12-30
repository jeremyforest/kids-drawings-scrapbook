import { PAGE_HEIGHT, PAGE_WIDTH } from "@/lib/layout";

export function BookCover({ title }: { title: string }) {
  return (
    <div
      className="relative w-full flex items-center justify-center"
      style={{
        aspectRatio: `${PAGE_WIDTH} / ${PAGE_HEIGHT}`,
        background: "linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%)",
      }}
    >
      <div className="absolute inset-[6%] border border-white/40" />
      <div className="relative text-center px-[12%]">
        <h2 className="font-serif text-white text-2xl md:text-3xl font-bold leading-snug break-words">
          {title}
        </h2>
        <p className="mt-6 text-blue-100 text-sm tracking-wide">
          A scrapbook of drawings
        </p>
      </div>
    </div>
  );
}
