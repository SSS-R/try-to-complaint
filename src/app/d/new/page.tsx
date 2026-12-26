import { Shell } from "../_components/shell";
import { FORM_BARS, Load } from "../_components/ui";
import { parseBoard } from "../_components/util";
import { Composer } from "./composer";

export default function New(props: PageProps<"/d/new">) {
  return (
    <Shell nav="new">
      <Load bars={FORM_BARS} label="Opening the form"><Start params={props.searchParams} /></Load>
    </Shell>
  );
}

// The phone's Create button sends the board along, so it is already chosen here.
async function Start({ params }: { params: PageProps<"/d/new">["searchParams"] }) {
  const { board } = await params;
  const slug = parseBoard(Array.isArray(board) ? board[0] : board);
  return <Composer key={slug} board={slug} />;
}
