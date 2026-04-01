/**
 * Normalize GuardDuty and Security Hub findings into a unified data model.
 */

const SEVERITY_ORDER = { CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1, INFORMATIONAL: 0 }

function gdSeverityLabel(score) {
  if (score >= 9) return 'CRITICAL'
  if (score >= 7) return 'HIGH'
  if (score >= 4) return 'MEDIUM'
  if (score >= 1) return 'LOW'
  return 'INFORMATIONAL'
}

function normalizeGuardDutyFinding(raw) {
  const severity = gdSeverityLabel(raw.Severity || 0)
  const resources = raw.Resources || []
  const primaryResource = resources[0] || {}

  return {
    id: raw.Id || `gd-${Math.random()}`,
    service: 'GuardDuty',
    severity,
    severityScore: raw.Severity || 0,
    severityOrder: SEVERITY_ORDER[severity] ?? 0,
    title: raw.Title || raw.Type || 'Unknown',
    type: raw.Type || '',
    resourceId:
      primaryResource.Id ||
      primaryResource.InstanceDetails?.InstanceId ||
      primaryResource.S3BucketDetails?.[0]?.Name ||
      '',
    resourceType: primaryResource.Type || '',
    accountId: raw.AccountId || '',
    region: raw.Region || '',
    updatedAt: raw.UpdatedAt || raw.CreatedAt || '',
    raw,
  }
}

function normalizeSecurityHubFinding(raw) {
  const labelRaw = raw.Severity?.Label || raw.Severity?.Product || 'INFORMATIONAL'
  const severity = labelRaw.toUpperCase()
  const validSeverity = SEVERITY_ORDER.hasOwnProperty(severity) ? severity : 'INFORMATIONAL'

  const resources = raw.Resources || []
  const primaryResource = resources[0] || {}

  // Derive a display type: prefer Compliance.SecurityControlId, then Types[0], then GeneratorId
  const findingType =
    raw.Compliance?.SecurityControlId ||
    (raw.Types || [])[0] ||
    raw.GeneratorId ||
    raw.ProductName ||
    ''

  return {
    id: raw.Id || `sh-${Math.random()}`,
    service: 'SecurityHub',
    severity: validSeverity,
    severityScore: raw.Severity?.Normalized ?? raw.Severity?.Product ?? 0,
    severityOrder: SEVERITY_ORDER[validSeverity] ?? 0,
    title: raw.Title || findingType || 'Unknown',
    type: findingType,
    resourceId: primaryResource.Id || '',
    resourceType: primaryResource.Type || '',
    accountId: raw.AwsAccountId || '',
    region: raw.Region || '',
    updatedAt: raw.UpdatedAt || raw.CreatedAt || '',
    raw,
  }
}

/**
 * @param {Array} guarddutyRaw  - Raw GuardDuty findings from API
 * @param {Array} securityhubRaw - Raw Security Hub findings from API
 * @returns {Array} Normalized findings sorted by severity desc
 */
export function normalizeFindings(guarddutyRaw = [], securityhubRaw = []) {
  const gdFindings = guarddutyRaw.map(normalizeGuardDutyFinding)
  const shFindings = securityhubRaw.map(normalizeSecurityHubFinding)

  return [...gdFindings, ...shFindings].sort((a, b) => {
    // Primary: severity order desc
    if (b.severityOrder !== a.severityOrder) return b.severityOrder - a.severityOrder
    // Secondary: numeric score desc
    return b.severityScore - a.severityScore
  })
}
