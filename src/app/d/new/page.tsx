import { Shell } from "../_components/shell";
import { Composer } from "./composer";

export default function New() {
  return (
    <Shell nav="new">
      <Composer />
    </Shell>
  );
}
