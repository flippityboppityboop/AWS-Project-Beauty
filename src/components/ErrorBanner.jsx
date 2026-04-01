export default function ErrorBanner({ error, onDismiss }) {
  const isPermission =
    error?.code === 'AccessDeniedException' ||
    error?.code === 'UnauthorizedException' ||
    error?.code === 'AuthorizationErrorException'

  const isExpired =
    error?.code === 'ExpiredTokenException' || error?.code === 'ExpiredToken'

  const icon = isExpired ? '🔑' : isPermission ? '🚫' : '⚠️'

  return (
    <div className="flex items-start gap-3 bg-red-950/40 border border-red-700/50 rounded-md px-3 py-2.5 text-sm">
      <span className="flex-shrink-0 mt-0.5">{icon}</span>
      <div className="flex-1 min-w-0">
        {error.service && (
          <span className="text-xs font-semibold text-red-400 uppercase mr-2">{error.service}</span>
        )}
        <span className="text-red-200">{error.message}</span>
      </div>
      <button
        onClick={onDismiss}
        className="flex-shrink-0 text-red-400 hover:text-red-200 transition-colors ml-2 text-base leading-none"
        aria-label="Dismiss error"
      >
        ✕
      </button>
    </div>
  )
}
