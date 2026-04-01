const { app, BrowserWindow, ipcMain, dialog } = require('electron')
const path = require('path')
const fs = require('fs')
const os = require('os')

// ─── Window Management ───────────────────────────────────────────────────────

let mainWindow

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    title: 'AWS Security Findings Viewer',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
    backgroundColor: '#0f172a',
    show: false,
  })

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL)
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'))
  }

  mainWindow.once('ready-to-show', () => mainWindow.show())
}

app.whenReady().then(() => {
  createWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

// ─── AWS Profile Parsing ──────────────────────────────────────────────────────

function parseIniFile(filePath) {
  const sections = {}
  if (!fs.existsSync(filePath)) return sections

  const content = fs.readFileSync(filePath, 'utf-8')
  let currentSection = null

  for (const rawLine of content.split('\n')) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#') || line.startsWith(';')) continue

    const sectionMatch = line.match(/^\[(.+)\]$/)
    if (sectionMatch) {
      currentSection = sectionMatch[1].trim()
      sections[currentSection] = {}
      continue
    }

    if (currentSection) {
      const eqIdx = line.indexOf('=')
      if (eqIdx > 0) {
        const key = line.slice(0, eqIdx).trim()
        const value = line.slice(eqIdx + 1).trim()
        sections[currentSection][key] = value
      }
    }
  }

  return sections
}

function getProfiles() {
  const configPath = path.join(os.homedir(), '.aws', 'config')
  const credPath = path.join(os.homedir(), '.aws', 'credentials')

  const configSections = parseIniFile(configPath)
  const credSections = parseIniFile(credPath)

  const profiles = {}

  // Parse ~/.aws/config — profiles appear as [profile name] or [default]
  for (const [section, values] of Object.entries(configSections)) {
    let name
    if (section === 'default') {
      name = 'default'
    } else if (section.startsWith('profile ')) {
      name = section.slice('profile '.length).trim()
    } else {
      continue
    }
    profiles[name] = {
      name,
      region: values.region || values.aws_region || 'us-east-1',
    }
  }

  // Also include profiles that only exist in credentials file
  for (const section of Object.keys(credSections)) {
    if (!profiles[section]) {
      profiles[section] = { name: section, region: 'us-east-1' }
    }
  }

  return Object.values(profiles).sort((a, b) =>
    a.name === 'default' ? -1 : b.name === 'default' ? 1 : a.name.localeCompare(b.name)
  )
}

ipcMain.handle('aws:getProfiles', () => {
  try {
    return { profiles: getProfiles() }
  } catch (err) {
    return { profiles: [], error: err.message }
  }
})

// ─── AWS SDK Imports ──────────────────────────────────────────────────────────

const {
  GuardDutyClient,
  ListDetectorsCommand,
  ListFindingsCommand,
  GetFindingsCommand: GDGetFindingsCommand,
} = require('@aws-sdk/client-guardduty')

const {
  SecurityHubClient,
  GetFindingsCommand: SHGetFindingsCommand,
} = require('@aws-sdk/client-securityhub')

const { fromIni } = require('@aws-sdk/credential-providers')

// ─── Helper: Sanitize for IPC ─────────────────────────────────────────────────

function sanitize(obj) {
  return JSON.parse(JSON.stringify(obj))
}

// ─── Helper: Map AWS errors to user-friendly messages ────────────────────────

function friendlyError(err, service, profile, region) {
  const code = err.name || err.code || ''
  const name = err.$metadata?.httpStatusCode

  if (code === 'ExpiredTokenException' || code === 'ExpiredToken') {
    return {
      code,
      service,
      message: `Your AWS credentials for profile "${profile}" have expired. Run \`aws sso login --profile ${profile}\` or refresh your credentials.`,
    }
  }
  if (
    code === 'AccessDeniedException' ||
    code === 'UnauthorizedException' ||
    code === 'AuthorizationErrorException' ||
    name === 403
  ) {
    const permMap = {
      GuardDuty: 'guardduty:ListDetectors, guardduty:ListFindings, guardduty:GetFindings',
      SecurityHub: 'securityhub:GetFindings',
    }
    return {
      code,
      service,
      message: `Access denied for profile "${profile}". Ensure your IAM role has: ${permMap[service] || 'required permissions'}.`,
    }
  }
  if (
    code === 'NoCredentialProviders' ||
    code === 'CredentialsProviderError' ||
    code === 'ProfileNotFound'
  ) {
    return {
      code,
      service,
      message: `No credentials found for profile "${profile}". Check your ~/.aws/config and ~/.aws/credentials files.`,
    }
  }
  if (
    code === 'NetworkingError' ||
    code === 'TimeoutError' ||
    code === 'ENOTFOUND' ||
    code === 'ETIMEDOUT'
  ) {
    return {
      code,
      service,
      message: `Network timeout connecting to AWS ${service} in ${region}. Check your internet connection or VPN.`,
    }
  }
  if (code === 'BadRequestException' && service === 'SecurityHub') {
    return {
      code,
      service,
      message: `Security Hub is not enabled in region "${region}" for profile "${profile}". Enable it in the AWS Console first.`,
      nonFatal: true,
    }
  }

  return {
    code,
    service,
    message: `${service} error: ${err.message || code}`,
  }
}

// ─── GuardDuty Fetching ───────────────────────────────────────────────────────

async function fetchGuardDutyFindings(profile, region, progressFn) {
  const credentials = fromIni({ profile })
  const client = new GuardDutyClient({ region, credentials })

  // Get all detector IDs
  let detectorIds = []
  let nextToken
  do {
    const res = await client.send(new ListDetectorsCommand({ MaxResults: 50, NextToken: nextToken }))
    detectorIds = detectorIds.concat(res.DetectorIds || [])
    nextToken = res.NextToken
  } while (nextToken)

  if (detectorIds.length === 0) {
    return { findings: [], warning: `GuardDuty has no detectors in region "${region}".` }
  }

  const allFindings = []

  for (const detectorId of detectorIds) {
    // List all finding IDs
    let findingIds = []
    let listToken
    do {
      const res = await client.send(
        new ListFindingsCommand({
          DetectorId: detectorId,
          MaxResults: 50,
          NextToken: listToken,
          FindingCriteria: {
            Criterion: {
              'service.archived': { Eq: ['false'] },
            },
          },
        })
      )
      findingIds = findingIds.concat(res.FindingIds || [])
      listToken = res.NextToken
      progressFn({ message: `GuardDuty: found ${findingIds.length} finding IDs...`, count: findingIds.length })
    } while (listToken)

    // Fetch findings in batches of 50 (API limit)
    for (let i = 0; i < findingIds.length; i += 50) {
      const batch = findingIds.slice(i, i + 50)
      const res = await client.send(
        new GDGetFindingsCommand({ DetectorId: detectorId, FindingIds: batch })
      )
      allFindings.push(...(res.Findings || []))
      progressFn({
        message: `GuardDuty: fetched ${Math.min(i + 50, findingIds.length)} / ${findingIds.length} findings`,
        count: allFindings.length,
      })
    }
  }

  return { findings: allFindings }
}

// ─── Security Hub Fetching ────────────────────────────────────────────────────

async function fetchSecurityHubFindings(profile, region, progressFn) {
  const credentials = fromIni({ profile })
  const client = new SecurityHubClient({ region, credentials })

  const allFindings = []
  let nextToken

  do {
    const res = await client.send(
      new SHGetFindingsCommand({
        MaxResults: 100,
        NextToken: nextToken,
        Filters: {
          RecordState: [{ Value: 'ACTIVE', Comparison: 'EQUALS' }],
          WorkflowStatus: [
            { Value: 'NEW', Comparison: 'EQUALS' },
            { Value: 'NOTIFIED', Comparison: 'EQUALS' },
          ],
        },
      })
    )
    allFindings.push(...(res.Findings || []))
    nextToken = res.NextToken
    progressFn({
      message: `Security Hub: fetched ${allFindings.length} findings...`,
      count: allFindings.length,
    })
  } while (nextToken)

  return { findings: allFindings }
}

// ─── Main Fetch Handler ───────────────────────────────────────────────────────

ipcMain.handle('aws:fetchFindings', async (event, { profile, region }) => {
  const progressFn = (data) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('aws:fetchFindings:progress', data)
    }
  }

  const results = {
    guardduty: { findings: [], error: null, warning: null },
    securityhub: { findings: [], error: null, warning: null },
  }

  // Fetch GuardDuty
  try {
    progressFn({ message: 'Connecting to GuardDuty...', count: 0 })
    const gdResult = await fetchGuardDutyFindings(profile, region, progressFn)
    results.guardduty.findings = sanitize(gdResult.findings)
    results.guardduty.warning = gdResult.warning || null
  } catch (err) {
    results.guardduty.error = friendlyError(err, 'GuardDuty', profile, region)
  }

  // Fetch Security Hub
  try {
    progressFn({ message: 'Connecting to Security Hub...', count: 0 })
    const shResult = await fetchSecurityHubFindings(profile, region, progressFn)
    results.securityhub.findings = sanitize(shResult.findings)
  } catch (err) {
    const fe = friendlyError(err, 'SecurityHub', profile, region)
    if (fe.nonFatal) {
      results.securityhub.warning = fe.message
    } else {
      results.securityhub.error = fe
    }
  }

  return results
})

// ─── CSV Save Dialog ──────────────────────────────────────────────────────────

ipcMain.handle('save-csv', async (event, csvContent) => {
  const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
    title: 'Export Findings to CSV',
    defaultPath: `aws-findings-${new Date().toISOString().slice(0, 10)}.csv`,
    filters: [{ name: 'CSV Files', extensions: ['csv'] }],
  })

  if (canceled || !filePath) return { saved: false }

  fs.writeFileSync(filePath, csvContent, 'utf-8')
  return { saved: true, filePath }
})
