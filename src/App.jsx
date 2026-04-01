import { useReducer, useEffect, useMemo, useCallback } from 'react'
import Header from './components/Header.jsx'
import FilterBar from './components/FilterBar.jsx'
import SeverityToggle from './components/SeverityToggle.jsx'
import FindingsTable from './components/FindingsTable.jsx'
import LoadingOverlay from './components/LoadingOverlay.jsx'
import ErrorBanner from './components/ErrorBanner.jsx'
import { normalizeFindings } from './utils/findings.js'
import { exportToCSV } from './utils/csvExport.js'

const SEVERITIES = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFORMATIONAL']

const initialState = {
  profiles: [],
  selectedProfile: null,
  selectedRegion: 'us-east-1',
  findings: [],
  loading: false,
  loadingMessage: '',
  loadingCount: 0,
  errors: [],
  warnings: [],
  searchText: '',
  severityFilters: {
    CRITICAL: true,
    HIGH: true,
    MEDIUM: true,
    LOW: true,
    INFORMATIONAL: true,
  },
  resourceFilter: '',
  serviceFilter: '',
  typeFilter: '',
  expandedRowId: null,
  sortField: 'severityScore',
  sortDirection: 'desc',
  hasFetched: false,
}

function reducer(state, action) {
  switch (action.type) {
    case 'SET_PROFILES':
      return {
        ...state,
        profiles: action.profiles,
        selectedProfile: action.profiles[0]?.name || null,
        selectedRegion: action.profiles[0]?.region || 'us-east-1',
      }
    case 'SET_PROFILE':
      return {
        ...state,
        selectedProfile: action.profile,
        selectedRegion: action.region || state.selectedRegion,
      }
    case 'SET_REGION':
      return { ...state, selectedRegion: action.region }
    case 'FETCH_START':
      return {
        ...state,
        loading: true,
        loadingMessage: 'Initializing...',
        loadingCount: 0,
        errors: [],
        warnings: [],
        findings: [],
        expandedRowId: null,
        hasFetched: false,
      }
    case 'FETCH_PROGRESS':
      return {
        ...state,
        loadingMessage: action.message,
        loadingCount: action.count,
      }
    case 'FETCH_DONE':
      return {
        ...state,
        loading: false,
        findings: action.findings,
        errors: action.errors,
        warnings: action.warnings,
        hasFetched: true,
      }
    case 'SET_SEARCH':
      return { ...state, searchText: action.value }
    case 'SET_FILTER':
      return { ...state, [action.field]: action.value }
    case 'TOGGLE_SEVERITY':
      return {
        ...state,
        severityFilters: {
          ...state.severityFilters,
          [action.severity]: !state.severityFilters[action.severity],
        },
      }
    case 'SET_SEVERITIES_ALL':
      return {
        ...state,
        severityFilters: Object.fromEntries(SEVERITIES.map((s) => [s, action.value])),
      }
    case 'TOGGLE_ROW':
      return {
        ...state,
        expandedRowId: state.expandedRowId === action.id ? null : action.id,
      }
    case 'SET_SORT':
      return {
        ...state,
        sortField: action.field,
        sortDirection:
          state.sortField === action.field && state.sortDirection === 'desc' ? 'asc' : 'desc',
      }
    case 'DISMISS_ERROR':
      return { ...state, errors: state.errors.filter((_, i) => i !== action.index) }
    default:
      return state
  }
}

export default function App() {
  const [state, dispatch] = useReducer(reducer, initialState)

  // Load profiles on mount
  useEffect(() => {
    if (window.awsApi) {
      window.awsApi.getProfiles().then(({ profiles }) => {
        dispatch({ type: 'SET_PROFILES', profiles: profiles || [] })
      })
    }
  }, [])

  // Keyboard shortcut: Escape closes expanded row
  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'Escape' && state.expandedRowId) {
        dispatch({ type: 'TOGGLE_ROW', id: state.expandedRowId })
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [state.expandedRowId])

  const handleFetch = useCallback(async () => {
    if (!state.selectedProfile) return
    dispatch({ type: 'FETCH_START' })

    // Subscribe to progress updates
    let removeListener = null
    if (window.awsApi) {
      removeListener = window.awsApi.onProgress((data) => {
        dispatch({ type: 'FETCH_PROGRESS', message: data.message, count: data.count })
      })
    }

    try {
      const results = await window.awsApi.fetchFindings(state.selectedProfile, state.selectedRegion)

      const errors = []
      const warnings = []

      if (results.guardduty.error) errors.push(results.guardduty.error)
      if (results.guardduty.warning) warnings.push({ service: 'GuardDuty', message: results.guardduty.warning })
      if (results.securityhub.error) errors.push(results.securityhub.error)
      if (results.securityhub.warning) warnings.push({ service: 'SecurityHub', message: results.securityhub.warning })

      const rawGD = results.guardduty.findings || []
      const rawSH = results.securityhub.findings || []
      const findings = normalizeFindings(rawGD, rawSH)

      dispatch({ type: 'FETCH_DONE', findings, errors, warnings })
    } catch (err) {
      dispatch({
        type: 'FETCH_DONE',
        findings: [],
        errors: [{ service: 'General', message: err.message }],
        warnings: [],
      })
    } finally {
      if (removeListener) removeListener()
    }
  }, [state.selectedProfile, state.selectedRegion])

  // Derived: filtered + sorted findings
  const filteredFindings = useMemo(() => {
    const q = state.searchText.toLowerCase()
    const rf = state.resourceFilter.toLowerCase()
    const sf = state.serviceFilter.toLowerCase()
    const tf = state.typeFilter.toLowerCase()

    let results = state.findings.filter((f) => {
      if (!state.severityFilters[f.severity]) return false

      if (q) {
        const haystack = [f.title, f.type, f.resourceId, f.resourceType, f.accountId, f.service]
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(q)) return false
      }

      if (rf && !`${f.resourceId} ${f.resourceType}`.toLowerCase().includes(rf)) return false
      if (sf && !f.service.toLowerCase().includes(sf)) return false
      if (tf && !f.type.toLowerCase().includes(tf)) return false

      return true
    })

    // Sort
    results = [...results].sort((a, b) => {
      let cmp = 0
      if (state.sortField === 'severityScore') {
        cmp = b.severityScore - a.severityScore
      } else if (state.sortField === 'updatedAt') {
        cmp = new Date(b.updatedAt) - new Date(a.updatedAt)
      } else if (state.sortField === 'title') {
        cmp = a.title.localeCompare(b.title)
      } else if (state.sortField === 'service') {
        cmp = a.service.localeCompare(b.service)
      }
      return state.sortDirection === 'desc' ? cmp : -cmp
    })

    return results
  }, [
    state.findings,
    state.searchText,
    state.severityFilters,
    state.resourceFilter,
    state.serviceFilter,
    state.typeFilter,
    state.sortField,
    state.sortDirection,
  ])

  const handleExport = useCallback(async () => {
    if (!filteredFindings.length || !window.awsApi) return
    const csv = exportToCSV(filteredFindings)
    const result = await window.awsApi.saveCSV(csv)
    if (!result.saved) return
  }, [filteredFindings])

  const handleProfileChange = useCallback(
    (name) => {
      const profile = state.profiles.find((p) => p.name === name)
      dispatch({ type: 'SET_PROFILE', profile: name, region: profile?.region })
    },
    [state.profiles]
  )

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-slate-900">
      <Header
        profiles={state.profiles}
        selectedProfile={state.selectedProfile}
        selectedRegion={state.selectedRegion}
        onProfileChange={handleProfileChange}
        onRegionChange={(r) => dispatch({ type: 'SET_REGION', region: r })}
        onFetch={handleFetch}
        loading={state.loading}
        findingsCount={filteredFindings.length}
        totalCount={state.findings.length}
        onExport={handleExport}
        hasFetched={state.hasFetched}
      />

      {state.errors.length > 0 && (
        <div className="px-4 pt-2 space-y-1">
          {state.errors.map((err, i) => (
            <ErrorBanner
              key={i}
              error={err}
              onDismiss={() => dispatch({ type: 'DISMISS_ERROR', index: i })}
            />
          ))}
        </div>
      )}

      {state.warnings.length > 0 && (
        <div className="px-4 pt-2 space-y-1">
          {state.warnings.map((w, i) => (
            <div
              key={i}
              className="flex items-center gap-2 text-sm text-yellow-300 bg-yellow-900/30 border border-yellow-700/50 rounded-md px-3 py-2"
            >
              <span className="text-yellow-400">⚠</span>
              <span>{w.message}</span>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center gap-4 px-4 py-2 border-b border-slate-700">
        <FilterBar
          searchText={state.searchText}
          resourceFilter={state.resourceFilter}
          serviceFilter={state.serviceFilter}
          typeFilter={state.typeFilter}
          onSearch={(v) => dispatch({ type: 'SET_SEARCH', value: v })}
          onResourceFilter={(v) => dispatch({ type: 'SET_FILTER', field: 'resourceFilter', value: v })}
          onServiceFilter={(v) => dispatch({ type: 'SET_FILTER', field: 'serviceFilter', value: v })}
          onTypeFilter={(v) => dispatch({ type: 'SET_FILTER', field: 'typeFilter', value: v })}
        />
        <SeverityToggle
          severityFilters={state.severityFilters}
          onToggle={(s) => dispatch({ type: 'TOGGLE_SEVERITY', severity: s })}
          onToggleAll={(v) => dispatch({ type: 'SET_SEVERITIES_ALL', value: v })}
        />
      </div>

      <div className="flex-1 overflow-hidden relative">
        {state.loading && (
          <LoadingOverlay message={state.loadingMessage} count={state.loadingCount} />
        )}

        <FindingsTable
          findings={filteredFindings}
          expandedRowId={state.expandedRowId}
          onToggleRow={(id) => dispatch({ type: 'TOGGLE_ROW', id })}
          sortField={state.sortField}
          sortDirection={state.sortDirection}
          onSort={(field) => dispatch({ type: 'SET_SORT', field })}
          hasFetched={state.hasFetched}
          loading={state.loading}
        />
      </div>
    </div>
  )
}
