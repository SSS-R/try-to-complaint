import Link from "next/link";
import { ChatsCircle } from "@phosphor-icons/react/dist/ssr";
import { currentUser } from "@/auth/current-user";
import { BOARDS, boardName } from "@/domain/boards";
import { listPosts } from "@/domain/complaints";
import { Segmented } from "../_components/controls";
import { PostCard } from "../_components/post-card";
import { Shell, type Nav } from "../_components/shell";
import { SORTS, homeHref, parseBoard, parseSort } from "../_components/util";

const PAGE = 20;

export default async function Home(props: PageProps<"/d/home">) {
  const sp = await props.searchParams;
  const one = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v);
  const board = parseBoard(one(sp.board));
  const sort = parseSort(one(sp.sort));
  const mine = one(sp.mine) === "1";
  const q = one(sp.q)?.replaceAll("\0", "").trim().slice(0, 100) || undefined;
  const n = Math.min(Math.max(PAGE, Number.parseInt(one(sp.n) ?? "") || PAGE), 500);

  // One extra row tells us whether there is more to show.
  const me = await currentUser();
  const found = await listPosts(me, { board, sort, mine, q, limit: n + 1 });
  const posts = found.slice(0, n);

  const nav: Nav | undefined = board || q ? undefined : mine ? "mine" : sort === "resolved" ? "resolved" : "home";
  const heading = q ? `Results for “${q}”` : mine ? "My complaints" : board ? boardName(board) : sort === "resolved" ? "Resolved" : "Home";
  // The whole feed has its own Resolved page in the sidebar. A board, a search and My complaints only have this tab.
  const narrowed = !!(board || mine || q);

  return (
    <Shell nav={nav} board={board} q={q}>
      <h1 className={narrowed || sort === "resolved" ? "d-feedtitle" : "d-sr"}>{heading}</h1>
      <nav className="d-chips" aria-label="Boards">
        <Link href={homeHref({ sort, mine, q })} aria-current={board ? undefined : "true"}>All</Link>
        {BOARDS.map((b) => (
          <Link key={b.slug} href={homeHref({ board: b.slug, sort, mine, q })} aria-current={board === b.slug ? "true" : undefined}>{b.name}</Link>
        ))}
      </nav>
      {(narrowed || sort !== "resolved") && <Segmented active={sort} items={SORTS.filter((s) => narrowed || s.key !== "resolved").map(({ key, label }) => ({ key, label, href: homeHref({ board, sort: key, mine, q }) }))} />}
      {posts.length ? (
        <div className="d-feed">
          {posts.map((c) => <PostCard key={c.id} c={c} plain={me.admin || c.hidden} />)}
          {found.length > n && <Link href={homeHref({ board, sort, mine, q, n: n + PAGE })} scroll={false} className="d-btn d-more">Show more</Link>}
        </div>
      ) : (
        <div className="d-empty d-arrive">
          <ChatsCircle size={36} aria-hidden="true" />
          <h2 className="d-h2">{q ? "No complaints match your search" : mine ? "None of your complaints are here" : "No complaints here yet"}</h2>
          <p className="d-muted">{q ? "Try fewer words, or a complaint number." : "If something here bothers you, say it. Nobody will see your name."}</p>
          {!me.admin && <Link href="/d/new" className="d-btn d-btn-primary">File a complaint</Link>}
        </div>
      )}
    </Shell>
  );
}

export const instant = false;
