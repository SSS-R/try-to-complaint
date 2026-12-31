"use client";
import { useActionState, useCallback, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { WarningCircle } from "@phosphor-icons/react/dist/ssr";
import { BOARDS, type BoardSlug } from "@/domain/boards";
import { LIMITS } from "@/domain/validate";
import { savePost, type SaveState } from "../actions";
import { Submit, useErrors, useSend } from "../_components/motion";
import { Similar } from "../_components/similar";
import { Done, Go } from "../_components/ui";

type Draft = { id: number; board: BoardSlug; title: string; body: string };

function Err({ id, text }: { id: string; text?: string }) {
  return text ? <p id={id} className="d-err"><WarningCircle size={16} aria-hidden="true" />{text}</p> : null;
}

// With `post` it edits that complaint, without it files a new one.
export function Composer({ post, board }: { post?: Draft; board?: BoardSlug }) {
  const [n, setN] = useState(0);
  const again = useCallback(() => setN((x) => x + 1), []);
  return <Form key={n} post={post} board={board} again={again} />;
}

function Form({ post, board = "" as BoardSlug, again }: { post?: Draft; board?: BoardSlug; again: () => void }) {
  const [s, action, pending] = useActionState<SaveState, FormData>(savePost.bind(null, post?.id ?? null), {
    errors: {}, values: post ?? { board, title: "", body: "" },
  });
  const [title, setTitle] = useState("");
  const form = useRef<HTMLFormElement>(null);
  const head = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (s.done) head.current?.focus();
  }, [s]);
  useErrors(form, s);
  const { props, err } = useSend(form, s, action);
  const id = useId();
  // Next.js keeps this page alive in the background, so start fresh once the student leaves the "filed" screen.
  useEffect(() => () => { if (s.done) again(); }, [s, again]);

  if (s.done) {
    return (
      <div className="d-section d-arrive" style={{ paddingTop: 20 }}>
        <Done />
        <h1 className="d-title-h1" ref={head} tabIndex={-1}>Complaint filed</h1>
        <p>It is number <strong>{s.done.id}</strong>. You can edit or withdraw it until an admin starts on it.</p>
        <div className="d-row">
          <Link href={`/c/${s.done.id}`} className="d-btn d-btn-primary">Open my complaint<Go /></Link>
          <button type="button" className="d-btn" onClick={again}>Write another</button>
        </div>
      </div>
    );
  }

  const errors = { board: err(s.errors.board, "board"), title: err(s.errors.title, "title"), body: err(s.errors.body, "body") };
  const bad = (k: "board" | "title" | "body", help?: string) => ({
    id: `${id}-${k}`, name: k,
    "aria-invalid": errors[k] ? true : undefined,
    "aria-describedby": [errors[k] && `${id}-${k}-e`, help].filter(Boolean).join(" ") || undefined,
  });
  return (
    <form ref={form} className="d-form" style={{ paddingTop: 20 }} {...props}>
      <h1 className="d-title-h1">{post ? `Edit complaint #${post.id}` : "New complaint"}</h1>
      {!post && <p className="d-muted">Nobody sees your name, not even admins.</p>}
      {s.failed && <p role="alert" className="d-fail"><WarningCircle size={20} aria-hidden="true" />{s.failed}</p>}
      <div className="d-field">
        <label className="d-label" htmlFor={`${id}-board`}>Board</label>
        <select className="d-input" defaultValue={s.values.board} {...bad("board")}>
          <option value="" disabled>Choose a board</option>
          {BOARDS.map((b) => <option key={b.slug} value={b.slug}>{b.name}</option>)}
        </select>
        <Err id={`${id}-board-e`} text={errors.board} />
      </div>
      <div className="d-field">
        <label className="d-label" htmlFor={`${id}-title`}>Title</label>
        <input className="d-input" maxLength={LIMITS.title} defaultValue={s.values.title} onChange={(e) => setTitle(e.target.value)} {...bad("title")} />
        <Err id={`${id}-title-e`} text={errors.title} />
        {!post && <Similar title={title} />}
      </div>
      <div className="d-field">
        <label className="d-label" htmlFor={`${id}-body`}>What happened</label>
        <textarea className="d-input" maxLength={LIMITS.body} defaultValue={s.values.body} {...bad("body", `${id}-help`)} />
        <p id={`${id}-help`} className="d-help"><span lang="bn">বাংলা বা English, যেকোনো ভাষায় লিখুন।</span> Don&apos;t name people.</p>
        <Err id={`${id}-body-e`} text={errors.body} />
      </div>
      <div className="d-row">
        <Submit pending={pending} busy={post ? "Saving" : "Posting"}>{post ? "Save changes" : "Post complaint"}</Submit>
        {post && <Link href={`/c/${post.id}`} className="d-btn">Cancel</Link>}
      </div>
    </form>
  );
}
