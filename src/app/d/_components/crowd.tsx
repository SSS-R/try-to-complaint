// Students per row, back to front: 142 in all, as many as pressed Me too on the sample above them.
// The front row keeps one more place, for the visitor.
const ROWS = [33, 29, 25, 22, 18, 15];
const BASE = [74, 106, 144, 190, 246, 316];
const W = 1440, MID = W / 2, BOX = `0 0 ${W} 460`;

// Everyone is the same figure on purpose. Only the spot they stand on differs, and it is fixed so server and browser agree.
// Each row is its own <svg>: the browser can then raise it as one layer instead of redrawing every figure in every frame.
export function Crowd() {
  return (
    <div className="d-crowd" aria-hidden="true">
      {ROWS.map((count, r) => {
        const front = r === ROWS.length - 1, places = count + (front ? 1 : 0), gap = 1560 / places, you = front ? places / 2 : -1;
        return (
          <svg key={r} viewBox={BOX} preserveAspectRatio="xMidYMax slice" style={{ "--row": r } as React.CSSProperties}>
            {r === 0 && <defs><path id="d-person" d="M0-86a25 25 0 0 1 25 25c0 11-5 20-13 25v5C35-26 48-10 48 18v150h-96V18c0-28 13-44 36-49v-5c-8-5-13-14-13-25a25 25 0 0 1 25-25Z" /></defs>}
            {Array.from({ length: places }, (_, n) => {
              const i = front ? (you + 1 + n) % places : n; // the visitor is drawn last, so nobody covers their outline
              const dx = i === you ? 0 : ((i * 37 + r * 17) % 9) - 4, dy = i === you ? 0 : ((i * 23 + r * 11) % 13) - 6;
              const x = MID + (i - Math.floor(places / 2) + (r % 2 ? 0 : 0.5)) * gap + dx;
              return <use key={i} href="#d-person" className={i === you ? "d-you" : undefined} transform={`translate(${x.toFixed(1)} ${BASE[r] + dy}) scale(${(gap / 94).toFixed(3)})`} />;
            })}
          </svg>
        );
      })}
      {/* Above the fade, so the word stays readable. */}
      <svg viewBox={BOX} preserveAspectRatio="xMidYMax slice" className="d-you-t" style={{ "--row": ROWS.length - 1 } as React.CSSProperties}><text x={MID} y={BASE[ROWS.length - 1] + 42}>You</text></svg>
    </div>
  );
}
