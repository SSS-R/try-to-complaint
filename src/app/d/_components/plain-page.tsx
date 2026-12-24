import type { ReactNode } from "react";
import { Brand } from "./ui";

// Sign-in, sign-up and setup: just the name and one card.
export const PlainPage = ({ children }: { children: ReactNode }) => (
  <>
    <div className="d-wrap"><header className="d-lhead"><Brand /></header></div>
    <main className="d-narrow">{children}</main>
  </>
);
export const Loading = () => <div className="d-card d-pad"><p className="d-note">Loading</p></div>;
