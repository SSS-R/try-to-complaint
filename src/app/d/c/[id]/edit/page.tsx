import { notFound, redirect } from "next/navigation";
import { currentUser } from "@/auth/current-user";
import { getPost } from "@/domain/complaints";
import { parseId } from "@/domain/validate";
import { Shell } from "../../../_components/shell";
import { Composer } from "../../../new/composer";

export default async function Edit(props: PageProps<"/d/c/[id]/edit">) {
  const id = parseId((await props.params).id);
  const post = id && (await getPost(await currentUser(), id));
  if (!post) notFound();
  if (!post.editable) redirect(`/d/c/${post.id}`);
  const draft = { id: post.id, board: post.board, title: post.title, body: post.body };
  return (
    <Shell board={post.board}>
      {/* key: a kept-alive form must not show the text from before the last save. */}
      <Composer key={JSON.stringify(draft)} post={draft} />
    </Shell>
  );
}

export const instant = false;
