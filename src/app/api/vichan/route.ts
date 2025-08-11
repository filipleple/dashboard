import { NextResponse } from "next/server";

export const revalidate = 180;

function stripHtml(s: string) { return s.replace(/<[^>]+>/g, ""); }
function trimSlash(s: string) { return s.replace(/\/+$/,""); }

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  const base  = searchParams.get("base")  ?? process.env.VICHAN_BASE ?? "https://lainchan.org";
  const board = searchParams.get("board") ?? process.env.VICHAN_BOARD ?? "random";
  const limit = Number(searchParams.get("limit") ?? 5);

  const root = `${trimSlash(base)}/${board}`;
  const candidates = [`${root}/catalog.json`, `${root}/0.json`];

  let pages: any = null;
  for (const url of candidates) {
    try {
      const r = await fetch(url, { next: { revalidate } });
      if (r.ok) {
        const json = await r.json();
        pages = Array.isArray(json) ? json : [{ threads: json.threads }];
        break;
      }
    } catch {}
  }

  if (!pages) {
    return NextResponse.json({ error: "failed to load catalog" }, { status: 502 });
  }

  const first = pages[0];
  const baseThreads = (first?.threads ?? []).slice(0, limit).map((t: any) => ({
    no: t.no,
    sub: t.sub ? stripHtml(t.sub) : (t.com ? stripHtml(t.com).slice(0, 80) : "(no subject)"),
    replies: t.replies ?? 0,
    time: t.time ?? 0
  }));

  const threads = await Promise.all(
    baseThreads.map(async (t) => {
      let replies = t.replies ?? 0;
      if (!replies) {
        try {
          const r = await fetch(`${root}/res/${t.no}.json`, { next: { revalidate } });
          if (r.ok) {
            const tj = await r.json();
            if (Array.isArray(tj.posts)) replies = Math.max(0, tj.posts.length - 1);
          }
        } catch {}
      }
      return { ...t, replies, url: `${root}/res/${t.no}.html` };
    })
  );

  return NextResponse.json({ threads });
}

