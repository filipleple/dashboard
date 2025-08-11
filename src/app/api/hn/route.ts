import { NextResponse } from "next/server";

export const revalidate = 300; // cache the response for 5 minutes on the server

type HNItem = {
  id: number;
  title: string;
  url?: string;
  by: string;
  score: number;
};

export async function GET() {
  const ids: number[] = await fetch(
    "https://hacker-news.firebaseio.com/v0/topstories.json",
    { next: { revalidate } }
  ).then(r => r.json());

  const top10 = ids.slice(0, 10);
  const items = await Promise.all(
    top10.map(id =>
      fetch(`https://hacker-news.firebaseio.com/v0/item/${id}.json`, { next: { revalidate } })
        .then(r => r.json())
        .catch(() => null)
    )
  );

  const stories: HNItem[] = items
    .filter(Boolean)
    .map((it: any) => ({ id: it.id, title: it.title, url: it.url, by: it.by, score: it.score }));

  return NextResponse.json({ stories });
}
