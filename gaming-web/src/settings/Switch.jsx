// An on/off switch with its label and a line about what it does.
export default function Switch({ id, label, about, checked, onChange, disabled = false }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <label htmlFor={id} className={`min-w-0 ${disabled ? '' : 'cursor-pointer'}`}>
        <span className="block text-sm font-medium text-ink">{label}</span>
        {about && <span className="mt-0.5 block text-xs text-muted">{about}</span>}
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:opacity-50 ${checked ? 'bg-brand' : 'bg-surface-2 ring-1 ring-line'}`}
      >
        <span className={`inline-block size-5 rounded-full shadow transition-transform ${checked ? 'translate-x-5 bg-brand-ink' : 'translate-x-0.5 bg-muted'}`} />
      </button>
    </div>
  );
}

// A row of choices, one of which is picked: [[value, label], ...].
export function Choice({ id, label, about, value, options, onChange }) {
  return (
    <fieldset className="py-3">
      <legend className="text-sm font-medium text-ink">{label}</legend>
      {about && <p className="mt-0.5 text-xs text-muted">{about}</p>}
      <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label={label}>
        {options.map(([v, text]) => (
          <button
            key={v}
            id={`${id}-${v}`}
            type="button"
            role="radio"
            aria-checked={value === v}
            onClick={() => onChange(v)}
            className={`rounded-md border px-3 py-1.5 text-sm font-medium transition ${value === v ? 'border-brand/60 bg-brand/15 text-ink' : 'border-line text-muted hover:text-ink'}`}
          >
            {text}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
