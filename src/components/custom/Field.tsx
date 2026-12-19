import { useId, type InputHTMLAttributes, type ReactNode } from "react";

interface FieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  required?: boolean;
  hint?: string;
  multiline?: boolean;
  options?: { value: string; label: string }[];
  type?: InputHTMLAttributes<HTMLInputElement>["type"];
  autoComplete?: string;
  placeholder?: string;
  children?: ReactNode;
}

/** One labelled control with its hint and inline error, wired up for screen readers. */
export default function Field({ label, value, onChange, error, required, hint, multiline, options, type = "text", autoComplete, placeholder }: FieldProps) {
  const id = useId();
  const described = [hint && `${id}-h`, error && `${id}-e`].filter(Boolean).join(" ") || undefined;
  const common = { id, value, "aria-invalid": !!error, "aria-describedby": described, "aria-required": required, onChange: (e: { target: { value: string } }) => onChange(e.target.value) };
  return (
    <div className={`cf-field ${multiline ? "cf-wide" : ""} ${error ? "has-error" : ""}`}>
      <label htmlFor={id}>{label} <small>{required ? "required" : "optional"}</small></label>
      {options ? (
        <select {...common}>{options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
      ) : multiline ? (
        <textarea {...common} rows={3} maxLength={3000} placeholder={placeholder} />
      ) : (
        <input {...common} type={type} autoComplete={autoComplete} placeholder={placeholder} maxLength={200} />
      )}
      {hint && <p id={`${id}-h`} className="cf-hint">{hint}</p>}
      {error && <p id={`${id}-e`} className="cf-error" role="alert">{error}</p>}
    </div>
  );
}
