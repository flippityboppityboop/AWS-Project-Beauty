import ProfileSelector from './ProfileSelector.jsx'
import RegionSelector from './RegionSelector.jsx'

export default function Header({
  profiles,
  selectedProfile,
  selectedRegion,
  onProfileChange,
  onRegionChange,
  onFetch,
  loading,
  findingsCount,
  totalCount,
  onExport,
  hasFetched,
}) {
  return (
    <header className="flex items-center gap-3 px-4 py-2.5 bg-slate-800 border-b border-slate-700 flex-shrink-0">
      {/* Logo / Title */}
      <div className="flex items-center gap-2 flex-shrink-0">
        <span className="text-lg">🛡️</span>
        <span className="font-semibold text-slate-100 text-sm whitespace-nowrap">
          AWS Security Findings
        </span>
      </div>

      <div className="w-px h-5 bg-slate-600 flex-shrink-0" />

      {/* Profile selector */}
      <ProfileSelector
        profiles={profiles}
        selected={selectedProfile}
        onChange={onProfileChange}
      />

      {/* Region selector */}
      <RegionSelector selected={selectedRegion} onChange={onRegionChange} />

      {/* Fetch button */}
      <button
        onClick={onFetch}
        disabled={loading || !selectedProfile}
        className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 disabled:text-slate-500
          text-white text-sm font-medium rounded-md transition-colors flex-shrink-0 disabled:cursor-not-allowed"
      >
        {loading ? (
          <>
            <span className="animate-spin">⟳</span>
            Fetching...
          </>
        ) : (
          <>
            <span>↻</span>
            Fetch Findings
          </>
        )}
      </button>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Findings count */}
      {hasFetched && (
        <div className="text-xs text-slate-400 whitespace-nowrap flex-shrink-0">
          {findingsCount === totalCount ? (
            <span>
              <span className="text-slate-200 font-medium">{totalCount}</span> findings
            </span>
          ) : (
            <span>
              <span className="text-slate-200 font-medium">{findingsCount}</span>
              <span className="text-slate-500"> / {totalCount}</span> findings
            </span>
          )}
        </div>
      )}

      {/* Export button */}
      {hasFetched && findingsCount > 0 && (
        <button
          onClick={onExport}
          disabled={loading}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-700 hover:bg-emerald-600 disabled:opacity-50
            text-white text-sm font-medium rounded-md transition-colors flex-shrink-0"
          title={`Export ${findingsCount} findings to CSV`}
        >
          <span>⬇</span>
          Export CSV
        </button>
      )}
    </header>
  )
}
