import { STATUS_LABEL, type Status } from "@/mock/data";
import { KEY } from "../_lib";

export default function StatusKey({ status }: { status: Status }) {
  return (
    <span className={`status s-${status}`}>
      <span className="key on" aria-hidden="true">{KEY[status]}</span>
      <span className="sc">{STATUS_LABEL[status]}</span>
    </span>
  );
}
