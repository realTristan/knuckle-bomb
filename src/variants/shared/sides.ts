// 2v2 and 3v3: who is with whom, from the picks in the lobby. Own picks first while their side has room, then whoever
// is left goes to the smaller side. The lobby shows it and the host's start takes it over as it stands (net/api.ts),
// because people arrive in the match one by one and could not be placed the same way there.

export function sidesFor(people: { id: string; side?: number }[], size: number) {
  const out = new Map<string, number>(),
    n = [0, 0],
    put = (p, t) => {
      out.set(p.id, t);
      n[t]++;
    };
  for (const p of people) {
    if (p.side >= 0 && n[p.side] < size) {
      put(p, p.side);
    }
  }
  for (const p of people) {
    if (!out.has(p.id)) {
      put(p, +(n[0] > n[1]));
    }
  }
  return out;
}
