import { WarningCircle } from "@phosphor-icons/react/dist/ssr";

export default function Field({ id, label, hint, error, children }: {
  id: string; label: string; hint?: React.ReactNode; error?: string; children: React.ReactNode;
}) {
  return (
    <div className="field">
      <label htmlFor={id} className="sc">{label}</label>
      {hint && <p id={`${id}-h`} className="hint">{hint}</p>}
      {children}
      {error && (
        <p id={`${id}-e`} className="err" role="alert">
          <WarningCircle size={18} aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
