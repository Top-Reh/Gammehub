// A box on the settings page without a save button: switches save as soon as they change.
export function SettingsBox({ title, about, status, children }) {
  return (
    <section aria-label={title} className="hud p-5 sm:p-6">
      <h2 className="font-display text-lg font-semibold">{title}</h2>
      {about && <div className="mt-1 text-sm text-muted">{about}</div>}
      {children && <div className="mt-3">{children}</div>}
      {status?.error && <p role="alert" className="mt-3 text-sm text-danger">{status.error}</p>}
      {status?.done && <p role="status" className="mt-3 text-sm text-brand">{status.done}</p>}
    </section>
  );
}

// One box on the settings page. It is a form: `onSubmit` runs on the button or Enter.
export default function SettingsCard({ title, about, onSubmit, button, busy, disabled, error, done, danger = false, children }) {
  return (
    <form
      aria-label={title}
      noValidate
      onSubmit={(e) => { e.preventDefault(); onSubmit(); }}
      className="hud p-5 sm:p-6"
      style={danger ? { '--hud': 'var(--color-danger)' } : undefined}
    >
      <h2 className="font-display text-lg font-semibold">{title}</h2>
      {about && <p className="mt-1 text-sm text-muted">{about}</p>}
      {children && <div className="mt-5 space-y-5">{children}</div>}
      {error && <p role="alert" className="mt-4 text-sm text-danger">{error}</p>}
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button type="submit" disabled={busy || disabled} className={`btn ${danger ? 'border border-danger/50 text-danger hover:bg-danger/10' : 'btn-primary'}`}>
          {busy ? 'Saving…' : button}
        </button>
        {done && <span role="status" className="text-sm text-brand">{done}</span>}
      </div>
    </form>
  );
}
