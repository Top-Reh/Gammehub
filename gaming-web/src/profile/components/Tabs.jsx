// Segmented tab bar. `tabs` is a list of names; `counts` optionally maps a name to a number.
export default function Tabs({ tabs, active, onChange, counts = {} }) {
  return (
    <div role="tablist" className="hide-scrollbar mt-8 flex gap-1 overflow-x-auto border-b border-line">
      {tabs.map((tab) => {
        const isActive = tab === active;
        return (
          <button
            key={tab}
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab)}
            className={`-mb-px flex shrink-0 items-center gap-2 border-b-2 px-3 pb-3 pt-1 text-sm font-medium transition-colors ${
              isActive ? 'border-brand text-ink' : 'border-transparent text-muted hover:text-ink'
            }`}
          >
            {tab}
            {counts[tab] != null && (
              <span className={`rounded-full px-1.5 text-xs ${isActive ? 'bg-brand/15 text-brand' : 'bg-surface-2 text-muted'}`}>
                {counts[tab]}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
