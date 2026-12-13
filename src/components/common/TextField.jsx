import React from "react";
export default function TextField({ label, name, set, value, error, message, ...props }) {
  return (
    <label>
      {label}
      <input
        {...props}
        name={name}
        value={value}
        onChange={(e) => set(name, e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? name + "-error" : undefined}
      />
      <small
        aria-hidden={!error}
        className="field-error"
        id={name + "-error"}
      >
        {error || message}
      </small>
    </label>
  );
}
