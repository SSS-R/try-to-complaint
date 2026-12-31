import { ViewTransition, type ReactNode } from "react";
import { Brand, FORM_BARS, Skeleton } from "./ui";

// Sign-in, sign-up and setup: just the name and one form.
export const PlainPage = ({ children }: { children: ReactNode }) => (
  <>
    <div className="d-wrap"><header className="d-lhead"><Brand /></header></div>
    {/* Outside <main>: React only slides a page when nothing wraps the transition. */}
    <ViewTransition enter="step" exit="step" default="none"><main className="d-narrow">{children}</main></ViewTransition>
  </>
);
export const Loading = () => <Skeleton bars={FORM_BARS} label="Loading" />;
