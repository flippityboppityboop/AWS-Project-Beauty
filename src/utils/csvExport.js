/**
 * Flatten a finding into a CSV-friendly flat object and generate CSV content.
 */

function escapeCell(value) {
  const str = value == null ? '' : String(value)
  // Quote cells that contain commas, quotes, or newlines
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

function flattenFinding(finding) {
  return {
    Severity: finding.severity,
    SeverityScore: finding.severityScore,
    Service: finding.service,
    Title: finding.title,
    Type: finding.type,
    ResourceId: finding.resourceId,
    ResourceType: finding.resourceType,
    AccountId: finding.accountId,
    Region: finding.region,
    UpdatedAt: finding.updatedAt,
    FindingId: finding.id,
  }
}

/**
 * Generate a CSV string from an array of normalized findings.
 * Only exports the findings currently visible (post-filter).
 *
 * @param {Array} findings - Filtered normalized findings
 * @returns {string} CSV content
 */
export function exportToCSV(findings) {
  if (!findings || findings.length === 0) return ''

  const rows = findings.map(flattenFinding)
  const headers = Object.keys(rows[0])

  const lines = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => headers.map((h) => escapeCell(row[h])).join(',')),
  ]

  return lines.join('\r\n')
}
