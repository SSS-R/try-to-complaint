import { useId, type ComponentProps } from "react";
import { WarningCircle } from "@phosphor-icons/react/dist/ssr";

// Label, input, help and error, tied together for screen readers.
export function Field({ label, name, help, error, ...input }: { label: string; name: string; help?: string; error?: string } & ComponentProps<"input">) {
  const id = useId(); // not the name: Next.js keeps earlier pages in the document, and two of them can have a "password"
  const notes = [help && `${id}-h`, error && `${id}-e`].filter(Boolean).join(" ");
  return (
    <div className="d-field">
      <label className="d-label" htmlFor={id}>{label}</label>
      <input id={id} name={name} aria-invalid={error ? true : undefined} aria-describedby={notes || undefined} {...input} className={`d-input ${input.className ?? ""}`} />
      {help && <p id={`${id}-h`} className="d-help">{help}</p>}
      {error && <p id={`${id}-e`} className="d-err"><WarningCircle size={16} aria-hidden="true" />{error}</p>}
    </div>
  );
}
