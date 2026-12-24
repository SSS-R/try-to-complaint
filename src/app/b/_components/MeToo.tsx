"use client";
import { useState } from "react";
import { UsersThree } from "@phosphor-icons/react/dist/ssr";

export default function MeToo({ count }: { count: number }) {
  const [on, setOn] = useState(false);
  return (
    <button type="button" className="btn" aria-pressed={on} onClick={() => setOn(!on)}>
      <UsersThree size={20} aria-hidden="true" />
      Me too, {count + (on ? 1 : 0)}
    </button>
  );
}
