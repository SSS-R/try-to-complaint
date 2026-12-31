import { currentUser } from "@/auth/current-user";
import { pausedUntil } from "@/domain/pause";
import { Paused } from "../_components/paused";
import { Shell } from "../_components/shell";
import { FORM_BARS, Load } from "../_components/ui";
import { parseBoard } from "../_components/util";
import { Composer } from "./composer";

export default function New(props: PageProps<"/new">) {
  return (
    <Shell nav="new">
      <Load bars={FORM_BARS} label="Opening the form"><Start params={props.searchParams} /></Load>
    </Shell>
  );
}

// The phone's Create button sends the board along, so it is already chosen here.
async function Start({ params }: { params: PageProps<"/new">["searchParams"] }) {
  const until = await pausedUntil(await currentUser());
  if (until) return <div className="d-form" style={{ paddingTop: 20 }}><h1 className="d-title-h1">New complaint</h1><Paused until={until} /></div>;
  const { board } = await params;
  const slug = parseBoard(Array.isArray(board) ? board[0] : board);
  return <Composer key={slug} board={slug} />;
}
