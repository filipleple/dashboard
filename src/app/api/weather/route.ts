import { NextResponse } from "next/server";

export const revalidate = 900; // 15 minutes

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const lat = searchParams.get("lat") ?? "52.23";  // Warsaw default
  const lon = searchParams.get("lon") ?? "21.01";
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&timezone=auto`;

  const data = await fetch(url, { next: { revalidate } }).then(r => r.json());
  return NextResponse.json({ weather: data.current_weather });
}
