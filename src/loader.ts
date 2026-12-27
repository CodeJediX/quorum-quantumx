import type { Study, Period } from "./data";
const cache = new Map<string, Promise<unknown>>();
async function read(name: string) {
  const link = "./" + name + ".json";
  if (import.meta.env.PROD && "DecompressionStream" in window) {
    try {
      const res = await fetch(link + ".gz");
      if (res.ok && res.body)
        return await new Response(
          res.body.pipeThrough(new DecompressionStream("gzip")),
        ).json();
    } catch {
      /* Plain JSON is also included in every build. */
    }
  }
  const res = await fetch(link);
  if (!res.ok) throw Error("Unable to load the selected archive");
  return res.json();
}
export function load<T>(name: string): Promise<T> {
  if (!cache.has(name))
    cache.set(
      name,
      read(name).catch((error) => {
        cache.delete(name);
        throw error;
      }),
    );
  return cache.get(name) as Promise<T>;
}
export async function getStudy(p: Period) {
  const s = await load<Study>(p);
  if (
    s.period !== p ||
    !s.daily?.length ||
    !s.months?.length ||
    s.experiments?.length !== 6
  )
    throw Error("Evidence mismatch");
  return s;
}
