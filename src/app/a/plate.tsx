import { STATUS_LABEL, type Status } from "@/mock/data";
import { toBn } from "./lib";

type Props = { plate?: string; status?: Status; size?: "hero" | "md" | "sm"; paint?: boolean };

// The signature element: a painted tin plate. Colour = status, and the status word is always printed.
export function Plate({ plate, status = "submitted", size = "sm", paint }: Props) {
  return (
    <div className={`plate plate--${size}${plate ? "" : " plate--blank"}${paint ? " paint" : ""}`} data-status={status}>
      <div className="plate-top">
        <span>TTC</span>
        {plate && <span className="plate-bn" lang="bn" aria-hidden="true">{toBn(plate)}</span>}
      </div>
      <div className="plate-no">{plate ?? "0000"}</div>
      <div className="plate-st">{plate ? STATUS_LABEL[status] : "No number yet"}</div>
    </div>
  );
}

export function StatusTag({ status }: { status: Status }) {
  return <span className="tag" data-status={status}>{STATUS_LABEL[status]}</span>;
}
