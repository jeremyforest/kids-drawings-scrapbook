# Kids Drawings Scrapbook

A web app for uploading high-resolution photos of your kids' drawings, organizing them into scrapbooks, and generating print-ready PDF books.

## Features

- **Upload drawings**: Drag and drop or click to upload multiple high-res images
- **Scrapbooks**: Organize drawings into themed scrapbooks
- **Arrange & Preview**: Design each book page visually — drag, resize, and rotate drawings freely on an open-book spread
- **Read book**: Read your scrapbook like a real book — cover page, two-page spreads with a spine, and page-turn navigation
- **PDF export**: Generate print-ready PDFs (8.5x11 pages) matching your arranged pages, with an optional illustrated cover
- **Online gallery**: Browse all your scrapbooks online

## Tech Stack

- [Next.js 16](https://nextjs.org) (App Router, TypeScript, Tailwind CSS)
- [pdf-lib](https://pdf-lib.js.org) for PDF generation
- File-based storage (JSON + local filesystem)

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Usage

1. Go to **Upload** to add drawings (you can optionally create a scrapbook at the same time)
2. Click on a scrapbook to view it, add/remove drawings, or download a print-ready PDF
3. The PDF has one drawing per page at standard letter size (8.5x11"), ready for any print shop

## Data Storage

- Uploaded images: `public/uploads/`
- Scrapbook metadata: `data/scrapbooks.json`
- Drawing metadata: `data/drawings.json`

## Docker

Run with Docker Compose (recommended) or plain Docker:

```bash
docker compose up --build -d
```

Then open http://localhost:3000. Your uploads and scrapbooks are stored in the
`scrapbook-data` Docker volume mounted at `/data`, so they survive container
restarts and upgrades. To back up your books, copy the `data` directory out of
that volume.

Without Compose:

```bash
docker build -t kids-scrapbook .
docker run -d -p 3000:3000 -v scrapbook-data:/data kids-scrapbook
```

## Deployment

This app can be deployed to [Vercel](https://vercel.com) or any Node.js host. For persistent storage in production, consider replacing the file-based storage in `lib/storage.ts` with a database (e.g., SQLite, Postgres) and object storage (e.g., Vercel Blob, S3).
