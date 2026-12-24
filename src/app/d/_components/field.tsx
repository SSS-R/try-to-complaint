import type { ComponentProps } from "react";
import { WarningCircle } from "@phosphor-icons/react/dist/ssr";

// Label, input, help and error, tied together for screen readers.
export function Field({ label, name, help, error, ...input }: { label: string; name: string; help?: string; error?: string } & ComponentProps<"input">) {
  const notes = [help && `${name}-h`, error && `${name}-e`].filter(Boolean).join(" ");
  return (
    <div className="d-field">
      <label className="d-label" htmlFor={name}>{label}</label>
      <input id={name} name={name} aria-invalid={error ? true : undefined} aria-describedby={notes || undefined} {...input} className={`d-input ${input.className ?? ""}`} />
      {help && <p id={`${name}-h`} className="d-help">{help}</p>}
      {error && <p id={`${name}-e`} className="d-err"><WarningCircle size={16} aria-hidden="true" />{error}</p>}
    </div>
  );
}
