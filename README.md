# AWS Security Findings Viewer

A lightweight, locally executed desktop application for Windows and macOS that aggregates and displays **AWS GuardDuty** and **AWS Security Hub** findings in a clean, searchable, filterable interface — improving on the native AWS Console experience.

---

## Features

- **AWS profile auto-discovery** — reads your existing `~/.aws/config` and `~/.aws/credentials` at runtime; no credential storage or caching
- **GuardDuty + Security Hub** — paginated fetching from both services, combined into a single unified view
- **Severity colour-coding** — Critical (red), High (orange), Medium (yellow), Low (blue), Informational (grey) badges with row-level tinting
- **Real-time filtering** — global search bar plus targeted filters for Resource ID/Type, Service, and Finding Type/Control
- **Severity quick-toggles** — show/hide any severity level with one click
- **Expandable rows** — click any finding to reveal the full raw JSON with a one-click Copy button
- **Sortable columns** — click Severity, Title, Service, or Last Updated headers to sort
- **CSV export** — exports only the currently filtered findings; opens a native Save dialog
- **User-space install** — no administrator/root privileges required on either platform

---

## Requirements

| Dependency | Minimum Version | Purpose |
|---|---|---|
| **Node.js** | 18.x LTS or later | Runtime + build toolchain |
| **npm** | 9.x (bundled with Node.js) | Package manager |
| **AWS CLI profiles** | Any | Source of credentials (`~/.aws/config`) |

> The app does **not** require the AWS CLI to be installed — it uses the AWS SDK directly and only reads the profile configuration files the CLI writes.

---

## Quick Setup

### macOS

```bash
# Clone the repository (if you haven't already)
git clone https://github.com/flippityboppityboop/AWS-Project-Beauty.git
cd AWS-Project-Beauty

# Run the setup script (installs Node.js via Homebrew if needed)
chmod +x setup.sh
./setup.sh

# Or, launch the app immediately after setup:
./setup.sh --launch
```

### Windows (PowerShell)

```powershell
# Clone the repository (if you haven't already)
git clone https://github.com/flippityboppityboop/AWS-Project-Beauty.git
cd AWS-Project-Beauty

# Run the setup script (installs Node.js via winget if needed)
.\setup.ps1

# Or, launch the app immediately after setup:
.\setup.ps1 -Launch
```

> **Note:** If you see an error about execution policy, run:
> ```powershell
> Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
> ```
> The setup script will attempt this automatically.

---

## Setup Script Details

Both scripts perform the same checks in order:

| Step | macOS (`setup.sh`) | Windows (`setup.ps1`) |
|---|---|---|
| Package manager | Checks/installs **Homebrew** | Checks **winget** (built-in on Windows 11/10) |
| Node.js | Installs via `brew install node` if missing | Installs via `winget install OpenJS.NodeJS.LTS` |
| npm | Verified as bundled with Node.js | Verified as bundled with Node.js |
| Git | Optional install offered | Optional install offered |
| AWS credentials | Reports profile count; shows setup hints if missing | Reports profile count; shows setup hints if missing |
| Xcode CLT | Checked on macOS (required for native modules) | N/A |
| Dependencies | `npm install` | `npm install` |

**Flags:**

| Flag | macOS | Windows | Effect |
|---|---|---|---|
| Check only | `--skip-install` | `-SkipInstall` | Report status, no auto-install |
| Auto-launch | `--launch` | `-Launch` | Run `npm run dev` on completion |

---

## Running the App

```bash
# Development mode (with hot-reload)
npm run dev

# Build distributable installers
npm run build
```

Built installers are placed in the `release/` directory:

| Platform | Output | Install type |
|---|---|---|
| Windows | `release/*.exe` (NSIS) | User-space — no UAC prompt |
| macOS | `release/*.dmg` | Drag-to-Applications |

---

## AWS Profile Setup

The app automatically populates the **Profile** dropdown from your existing AWS configuration. If you haven't set up profiles yet:

```bash
# Static access key / secret (simplest)
aws configure

# Named profile
aws configure --profile my-profile

# AWS SSO / Identity Center
aws configure sso --profile my-sso-profile

# After SSO setup, authenticate before launching the app:
aws sso login --profile my-sso-profile
```

Profiles are read from:
- `~/.aws/config` — profile names, regions, SSO settings, role ARNs
- `~/.aws/credentials` — static access key pairs

### Required IAM Permissions

The IAM identity (user, role, or SSO permission set) associated with your profile needs:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "guardduty:ListDetectors",
        "guardduty:ListFindings",
        "guardduty:GetFindings"
      ],
      "Resource": "*"
    },
    {
      "Effect": "Allow",
      "Action": [
        "securityhub:GetFindings"
      ],
      "Resource": "*"
    }
  ]
}
```

> **Read-only** — the app never writes to or modifies any AWS resources.

---

## Project Structure

```
AWS-Project-Beauty/
├── setup.sh                    # macOS/Linux setup script
├── setup.ps1                   # Windows PowerShell setup script
├── package.json                # Dependencies + build config
├── vite.config.js              # Vite + Electron plugin config
├── tailwind.config.js          # Tailwind CSS config
├── index.html                  # Vite HTML entry
├── electron/
│   ├── main.js                 # Electron main process
│   │                           #   • AWS profile parsing
│   │                           #   • GuardDuty + Security Hub fetch (paginated)
│   │                           #   • IPC handlers
│   │                           #   • Native CSV save dialog
│   └── preload.js              # contextBridge IPC surface
└── src/
    ├── App.jsx                 # Root component + useReducer state
    ├── main.jsx                # React entry point
    ├── index.css               # Tailwind directives + scrollbar styles
    ├── components/
    │   ├── Header.jsx          # Profile/region selectors, Fetch + Export buttons
    │   ├── ProfileSelector.jsx # Auto-populated profile dropdown
    │   ├── RegionSelector.jsx  # AWS region dropdown (all 29 regions)
    │   ├── FilterBar.jsx       # Global search + targeted filter inputs
    │   ├── SeverityToggle.jsx  # Severity quick-toggle checkboxes
    │   ├── FindingsTable.jsx   # Sortable data table with empty states
    │   ├── FindingRow.jsx      # Row + expandable JSON detail panel
    │   ├── SeverityBadge.jsx   # Colour-coded severity pill component
    │   ├── LoadingOverlay.jsx  # Spinner + progress message
    │   └── ErrorBanner.jsx     # Contextual error display with icons
    └── utils/
        ├── findings.js         # GuardDuty + Security Hub → unified model
        └── csvExport.js        # Findings flattener + CSV generator
```

---

## Security & Privacy

- **No credential storage** — credentials are never read by the app directly; `fromIni()` reads them at the OS level when making API calls
- **In-memory only** — all finding data lives in RAM and is discarded when the app closes
- **Disk writes** — the only intentional disk write is a user-initiated CSV export via native Save dialog
- **Electron security flags** — `contextIsolation: true`, `nodeIntegration: false`, `sandbox: false` (preload only), CSP headers applied
- **No telemetry** — the app makes no network requests except to the AWS APIs you explicitly invoke

---

## Troubleshooting

| Problem | Solution |
|---|---|
| "No AWS profiles found" | Run `aws configure` or check that `~/.aws/config` exists |
| "Credentials expired" | Re-authenticate: `aws sso login --profile <name>` or `aws configure` |
| "Access denied" | Add the required IAM permissions listed above |
| "GuardDuty not enabled" | Enable GuardDuty in the selected region via the AWS Console — this is a non-fatal warning |
| "Security Hub not enabled" | Enable Security Hub in the selected region — non-fatal warning |
| App won't start after `npm run dev` | Ensure Node.js ≥ 18: `node --version`. Re-run `setup.sh` / `setup.ps1` |
| Windows: script execution error | Run `Set-ExecutionPolicy RemoteSigned -Scope CurrentUser` in PowerShell |
| macOS: "developer cannot be verified" | Right-click the `.app` → Open, or run `xattr -rd com.apple.quarantine AWS\ Security\ Findings\ Viewer.app` |

---

## Building for Distribution

```bash
npm run build
```

Output in `release/`:

| File | Platform |
|---|---|
| `AWS Security Findings Viewer Setup x.x.x.exe` | Windows NSIS installer (user-space, no UAC) |
| `AWS Security Findings Viewer-x.x.x.dmg` | macOS disk image |

> **macOS notarization:** For public distribution, the DMG needs to be notarized with an Apple Developer account. The entitlements and hardened runtime are already configured in `package.json`.
