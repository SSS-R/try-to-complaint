import { CheckCircle, Eye, PaperPlaneTilt, XCircle } from "@phosphor-icons/react/dist/ssr";
import { STATUS_LABEL, type Status } from "@/mock/data";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const fmtDate = (iso: string) => `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;

export const STATUS_ICON = { submitted: PaperPlaneTilt, review: Eye, resolved: CheckCircle, rejected: XCircle } as const;

export function StatusLabel({ status }: { status: Status }) {
  const Icon = STATUS_ICON[status];
  return (
    <span className="status">
      <Icon size={16} aria-hidden /> {STATUS_LABEL[status]}
    </span>
  );
}
