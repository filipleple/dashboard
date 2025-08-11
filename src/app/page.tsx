import { headers } from "next/headers";
import Link from "next/link";

async function getJSON<T>(path: string) {
  const h = headers();
  const proto = h.get("x-forwarded-proto") ?? "http";
  const host  = h.get("host") ?? "localhost:3000";
  const r = await fetch(`${proto}://${host}${path}`, { cache: "no-store" });
  if (!r.ok) throw new Error(`GET ${path} -> ${r.status}`);
  return r.json() as Promise<T>;
}

export default async function Home() {
  const [{ stories }, { weather }, { threads }] = await Promise.all([
    getJSON<{ stories: Array<{ id:number; title:string; url?:string; by:string; score:number }> }>("/api/hn"),
    getJSON<{ weather: { temperature: number; windspeed: number } }>("/api/weather"),
    getJSON<{ threads: Array<{ no:number; sub:string; replies:number; time:number; url:string }> }>("/api/vichan?limit=5")
      .catch(() => ({ threads: [] }))
  ]);

  return (
    <main className="mx-auto max-w-5xl p-6 grid gap-6 md:grid-cols-3">
      <section className="rounded-2xl border p-4">
        <h2 className="text-xl font-semibold mb-2">Weather</h2>
        <div className="text-4xl font-bold">{Math.round(weather.temperature)}°C</div>
        <div>Wind {Math.round(weather.windspeed)} km/h</div>
      </section>

      <section className="md:col-span-2 rounded-2xl border p-4">
        <h2 className="text-xl font-semibold mb-2">Hacker News</h2>
        <ul className="space-y-2">
          {stories.map(s => (
            <li key={s.id} className="flex items-start gap-2">
              <span className="shrink-0 mt-1 text-sm opacity-60">{s.score}</span>
              <div>
                <Link href={s.url ?? `https://news.ycombinator.com/item?id=${s.id}`} className="hover:underline">
                  {s.title}
                </Link>
                <div className="text-sm opacity-70">by {s.by}</div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="md:col-span-3 rounded-2xl border p-4">
        <h2 className="text-xl font-semibold mb-2">Lainchan</h2>
        <div className="grid md:grid-cols-3 gap-3">
          {threads.map(t => (
            <article key={t.no} className="rounded-xl border p-3">
              <a href={t.url} target="_blank" rel="noreferrer" className="font-medium hover:underline">
                {t.sub}
              </a>
              <div className="text-sm opacity-70">{t.replies} replies</div>
            </article>
          ))}
          {threads.length === 0 && (
            <div className="text-sm opacity-70">No threads. Check VICHAN_BASE and VICHAN_BOARD.</div>
          )}
        </div>
      </section>
    </main>
  );
}
