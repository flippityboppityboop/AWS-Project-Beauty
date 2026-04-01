const SEVERITIES = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFORMATIONAL']

const SEVERITY_COLORS = {
  CRITICAL: 'text-red-400 border-red-600',
  HIGH: 'text-orange-400 border-orange-500',
  MEDIUM: 'text-yellow-400 border-yellow-500',
  LOW: 'text-blue-400 border-blue-400',
  INFORMATIONAL: 'text-slate-400 border-slate-500',
}

const SEVERITY_CHECK_COLORS = {
  CRITICAL: 'accent-red-500',
  HIGH: 'accent-orange-500',
  MEDIUM: 'accent-yellow-400',
  LOW: 'accent-blue-400',
  INFORMATIONAL: 'accent-slate-400',
}

export default function SeverityToggle({ severityFilters, onToggle, onToggleAll }) {
  const allOn = SEVERITIES.every((s) => severityFilters[s])
  const allOff = SEVERITIES.every((s) => !severityFilters[s])

  return (
    <div className="flex items-center gap-1 flex-shrink-0">
      <span className="text-xs text-slate-400 mr-1 whitespace-nowrap">Severity:</span>
      {SEVERITIES.map((s) => (
        <label
          key={s}
          className={`flex items-center gap-1 px-2 py-1 rounded border cursor-pointer text-xs font-medium transition-opacity ${
            severityFilters[s] ? SEVERITY_COLORS[s] : 'text-slate-600 border-slate-700 opacity-50'
          }`}
        >
          <input
            type="checkbox"
            checked={severityFilters[s]}
            onChange={() => onToggle(s)}
            className={`${SEVERITY_CHECK_COLORS[s]} cursor-pointer`}
          />
          <span className="hidden sm:inline">{s[0] + s.slice(1).toLowerCase()}</span>
          <span className="sm:hidden">{s[0]}</span>
        </label>
      ))}
      <button
        onClick={() => onToggleAll(allOff ? true : allOn ? false : true)}
        className="text-xs text-slate-400 hover:text-slate-200 px-2 py-1 ml-1 border border-slate-700 rounded hover:border-slate-500 transition-colors"
        title={allOn ? 'Deselect all' : 'Select all'}
      >
        {allOn ? 'None' : 'All'}
      </button>
    </div>
  )
}
