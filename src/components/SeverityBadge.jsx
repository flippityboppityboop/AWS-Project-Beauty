const BADGE_CLASSES = {
  CRITICAL: 'bg-red-600 text-white',
  HIGH: 'bg-orange-500 text-white',
  MEDIUM: 'bg-yellow-400 text-gray-900',
  LOW: 'bg-blue-400 text-white',
  INFORMATIONAL: 'bg-slate-500 text-white',
}

export const ROW_BG_CLASSES = {
  CRITICAL: 'bg-red-950/30 hover:bg-red-950/50',
  HIGH: 'bg-orange-950/20 hover:bg-orange-950/40',
  MEDIUM: 'bg-yellow-950/20 hover:bg-yellow-950/40',
  LOW: 'hover:bg-slate-700/50',
  INFORMATIONAL: 'hover:bg-slate-700/50',
}

export default function SeverityBadge({ severity }) {
  const classes = BADGE_CLASSES[severity] || BADGE_CLASSES.INFORMATIONAL
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold uppercase tracking-wide ${classes}`}>
      {severity}
    </span>
  )
}
