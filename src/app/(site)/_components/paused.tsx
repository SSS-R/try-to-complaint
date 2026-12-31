import { PauseCircle } from "@phosphor-icons/react/dist/ssr";
import { pauseText } from "@/domain/pause";

export const Paused = ({ until }: { until: Date }) => (
  <div className="d-fail">
    <PauseCircle size={22} aria-hidden="true" />
    <div>
      <p>{pauseText(until)}</p>
      <p>Nobody else sees this, not even admins.</p>
    </div>
  </div>
);
