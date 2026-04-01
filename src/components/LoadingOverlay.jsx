export default function LoadingOverlay({ message, count }) {
  return (
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-900/80 backdrop-blur-sm">
      <div className="flex flex-col items-center gap-4 bg-slate-800 border border-slate-700 rounded-xl px-8 py-6 shadow-2xl max-w-sm w-full mx-4">
        {/* Spinner */}
        <div className="relative">
          <div className="w-12 h-12 border-4 border-slate-600 border-t-blue-500 rounded-full animate-spin" />
          <span className="absolute inset-0 flex items-center justify-center text-lg">🛡️</span>
        </div>

        {/* Status */}
        <div className="text-center">
          <p className="text-sm font-medium text-slate-200 mb-1">
            {message || 'Fetching findings...'}
          </p>
          {count > 0 && (
            <p className="text-xs text-slate-400">
              {count} finding{count !== 1 ? 's' : ''} retrieved
            </p>
          )}
        </div>

        {/* Progress bar */}
        <div className="w-full bg-slate-700 rounded-full h-1">
          <div className="bg-blue-500 h-1 rounded-full animate-pulse w-3/4" />
        </div>

        <p className="text-xs text-slate-500 text-center">
          This may take a moment depending on the number of findings.
        </p>
      </div>
    </div>
  )
}
