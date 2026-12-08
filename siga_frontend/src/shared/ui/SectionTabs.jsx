export function SectionTabs({ tabs = [], activeId, onChange, ariaLabel = 'Secciones', className = '' }) {
  return (
    <nav
      role="tablist"
      aria-label={ariaLabel}
      className={`flex flex-wrap gap-1.5 p-1.5 rounded-2xl bg-surface border border-line shadow-xs ${className}`}
    >
      {tabs.map((tab) => {
        const active = tab.id === activeId;
        const Icon = tab.Icon || tab.icon;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange?.(tab.id)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer transition-all ${
              active
                ? 'bg-gradient-to-r from-[#0044B2] to-[#002D7A] text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80'
            }`}
          >
            {Icon && <Icon size={15} className="shrink-0" />}
            <span>{tab.label}</span>
            {typeof tab.count === 'number' && (
              <span
                className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold tabular-data ${
                  active
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}
