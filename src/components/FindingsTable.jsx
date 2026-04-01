import FindingRow from './FindingRow.jsx'

function SortIcon({ field, sortField, sortDirection }) {
  if (sortField !== field) return <span className="text-slate-600 ml-1">↕</span>
  return <span className="text-blue-400 ml-1">{sortDirection === 'desc' ? '↓' : '↑'}</span>
}

function ThButton({ children, field, sortField, sortDirection, onSort, className = '' }) {
  return (
    <th
      className={`px-3 py-2.5 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider cursor-pointer hover:text-slate-200 hover:bg-slate-700/50 select-none whitespace-nowrap ${className}`}
      onClick={() => onSort(field)}
    >
      {children}
      <SortIcon field={field} sortField={sortField} sortDirection={sortDirection} />
    </th>
  )
}

export default function FindingsTable({
  findings,
  expandedRowId,
  onToggleRow,
  sortField,
  sortDirection,
  onSort,
  hasFetched,
  loading,
}) {
  if (!hasFetched && !loading) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center px-8">
        <div className="text-5xl mb-4">🔍</div>
        <h2 className="text-xl font-semibold text-slate-300 mb-2">No findings loaded</h2>
        <p className="text-slate-500 text-sm max-w-md">
          Select an AWS profile and region above, then click{' '}
          <span className="text-blue-400 font-medium">Fetch Findings</span> to load GuardDuty and
          Security Hub findings.
        </p>
      </div>
    )
  }

  if (hasFetched && findings.length === 0 && !loading) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center px-8">
        <div className="text-5xl mb-4">✅</div>
        <h2 className="text-xl font-semibold text-slate-300 mb-2">No findings match your filters</h2>
        <p className="text-slate-500 text-sm">Try adjusting the search or severity toggles.</p>
      </div>
    )
  }

  return (
    <div className="h-full overflow-auto">
      <table className="w-full border-collapse table-fixed">
        <colgroup>
          <col style={{ width: '130px' }} />
          <col style={{ width: '70px' }} />
          <col style={{ width: '28%' }} />
          <col style={{ width: '25%' }} />
          <col style={{ width: '120px' }} />
          <col style={{ width: '160px' }} />
          <col style={{ width: '30px' }} />
        </colgroup>
        <thead className="sticky top-0 z-10 bg-slate-800 border-b border-slate-600">
          <tr>
            <ThButton field="severityScore" sortField={sortField} sortDirection={sortDirection} onSort={onSort}>
              Severity
            </ThButton>
            <ThButton field="service" sortField={sortField} sortDirection={sortDirection} onSort={onSort}>
              Source
            </ThButton>
            <ThButton field="title" sortField={sortField} sortDirection={sortDirection} onSort={onSort}>
              Title / Type
            </ThButton>
            <th className="px-3 py-2.5 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider whitespace-nowrap">
              Resource
            </th>
            <th className="px-3 py-2.5 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider whitespace-nowrap">
              Account ID
            </th>
            <ThButton field="updatedAt" sortField={sortField} sortDirection={sortDirection} onSort={onSort}>
              Last Updated
            </ThButton>
            <th className="px-2 py-2.5" />
          </tr>
        </thead>
        <tbody>
          {findings.map((finding) => (
            <FindingRow
              key={finding.id}
              finding={finding}
              expanded={expandedRowId === finding.id}
              onToggle={onToggleRow}
            />
          ))}
        </tbody>
      </table>
    </div>
  )
}
