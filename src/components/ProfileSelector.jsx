export default function ProfileSelector({ profiles, selected, onChange }) {
  if (profiles.length === 0) {
    return (
      <div className="text-xs text-yellow-400 bg-yellow-900/30 border border-yellow-700/50 rounded px-2 py-1.5 flex-shrink-0">
        No AWS profiles found in ~/.aws/config
      </div>
    )
  }

  return (
    <div className="flex items-center gap-1.5 flex-shrink-0">
      <label className="text-xs text-slate-400 whitespace-nowrap">Profile:</label>
      <select
        value={selected || ''}
        onChange={(e) => onChange(e.target.value)}
        className="bg-slate-700 border border-slate-600 text-slate-100 text-sm rounded-md px-2 py-1.5
          focus:outline-none focus:border-blue-500 cursor-pointer min-w-0 max-w-48"
      >
        {profiles.map((p) => (
          <option key={p.name} value={p.name}>
            {p.name}
          </option>
        ))}
      </select>
    </div>
  )
}
