import SeverityBadge, { ROW_BG_CLASSES } from './SeverityBadge.jsx'

function formatDate(iso) {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return iso
  }
}

function truncate(str, max = 60) {
  if (!str) return '—'
  return str.length > max ? str.slice(0, max) + '…' : str
}

export default function FindingRow({ finding, expanded, onToggle }) {
  const rowBg = ROW_BG_CLASSES[finding.severity] || ROW_BG_CLASSES.INFORMATIONAL

  return (
    <>
      <tr
        className={`border-b border-slate-700/50 cursor-pointer transition-colors ${rowBg} ${
          expanded ? 'ring-1 ring-inset ring-blue-500/50' : ''
        }`}
        onClick={() => onToggle(finding.id)}
      >
        {/* Severity */}
        <td className="px-3 py-2 whitespace-nowrap">
          <SeverityBadge severity={finding.severity} />
        </td>

        {/* Service */}
        <td className="px-3 py-2 whitespace-nowrap">
          <span
            className={`text-xs font-medium px-2 py-0.5 rounded ${
              finding.service === 'GuardDuty'
                ? 'bg-purple-900/50 text-purple-300 border border-purple-700/50'
                : 'bg-cyan-900/50 text-cyan-300 border border-cyan-700/50'
            }`}
          >
            {finding.service === 'GuardDuty' ? 'GD' : 'SH'}
          </span>
        </td>

        {/* Title */}
        <td className="px-3 py-2 max-w-xs">
          <div className="text-sm text-slate-100 font-medium truncate" title={finding.title}>
            {finding.title}
          </div>
          {finding.type && finding.type !== finding.title && (
            <div className="text-xs text-slate-500 truncate" title={finding.type}>
              {truncate(finding.type, 50)}
            </div>
          )}
        </td>

        {/* Resource ID */}
        <td className="px-3 py-2 max-w-xs">
          <div className="text-xs font-mono text-slate-300 truncate" title={finding.resourceId}>
            {finding.resourceId || '—'}
          </div>
          {finding.resourceType && (
            <div className="text-xs text-slate-500">{finding.resourceType}</div>
          )}
        </td>

        {/* Account ID */}
        <td className="px-3 py-2 whitespace-nowrap">
          <span className="text-xs font-mono text-slate-400">{finding.accountId || '—'}</span>
        </td>

        {/* Last Updated */}
        <td className="px-3 py-2 whitespace-nowrap">
          <span className="text-xs text-slate-400">{formatDate(finding.updatedAt)}</span>
        </td>

        {/* Expand indicator */}
        <td className="px-2 py-2 text-right whitespace-nowrap">
          <span className="text-slate-500 text-xs">{expanded ? '▲' : '▼'}</span>
        </td>
      </tr>

      {/* Expanded JSON detail row */}
      {expanded && (
        <tr className="bg-slate-800/60 border-b border-blue-500/30">
          <td colSpan={7} className="p-0">
            <div className="px-4 py-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Raw Finding JSON
                </span>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    navigator.clipboard.writeText(JSON.stringify(finding.raw, null, 2))
                  }}
                  className="text-xs text-slate-400 hover:text-slate-200 px-2 py-0.5 border border-slate-600 rounded hover:border-slate-400 transition-colors"
                >
                  Copy JSON
                </button>
              </div>
              <pre className="text-xs text-slate-300 bg-slate-900/80 rounded-md p-3 overflow-auto max-h-80 font-mono leading-relaxed">
                {JSON.stringify(finding.raw, null, 2)}
              </pre>
            </div>
          </td>
        </tr>
      )}
    </>
  )
}
