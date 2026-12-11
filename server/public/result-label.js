export function resultLabel(match) {
  const score = `${match.scoreA}–${match.scoreB}`;
  if (match.result === "draw") return `Draw ${score}`;
  const winner = match.result === "a" ? "A" : "B";
  return `Winner: player ${winner} · ${score}`;
}
