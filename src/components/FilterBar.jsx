function FilterInput({ placeholder, value, onChange, icon }) {
  return (
    <div className="relative flex-1 min-w-0">
      {icon && (
        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm pointer-events-none">
          {icon}
        </span>
      )}
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full bg-slate-800 border border-slate-600 rounded-md text-sm text-slate-100 placeholder-slate-500
          focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30
          ${icon ? 'pl-8 pr-3' : 'px-3'} py-1.5`}
      />
      {value && (
        <button
          onClick={() => onChange('')}
          className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 text-xs"
        >
          ✕
        </button>
      )}
    </div>
  )
}

export default function FilterBar({
  searchText,
  resourceFilter,
  serviceFilter,
  typeFilter,
  onSearch,
  onResourceFilter,
  onServiceFilter,
  onTypeFilter,
}) {
  return (
    <div className="flex items-center gap-2 flex-1 min-w-0">
      {/* Global search */}
      <FilterInput
        placeholder="Search all fields..."
        value={searchText}
        onChange={onSearch}
        icon="🔍"
      />

      {/* Resource filter */}
      <FilterInput
        placeholder="Resource ID / Type"
        value={resourceFilter}
        onChange={onResourceFilter}
      />

      {/* Service filter */}
      <div className="flex-shrink-0 w-36">
        <FilterInput
          placeholder="Service"
          value={serviceFilter}
          onChange={onServiceFilter}
        />
      </div>

      {/* Finding type / control */}
      <FilterInput
        placeholder="Finding Type / Control"
        value={typeFilter}
        onChange={onTypeFilter}
      />
    </div>
  )
}
