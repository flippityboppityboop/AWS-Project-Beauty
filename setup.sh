#!/usr/bin/env bash
# setup.sh — AWS Security Findings Viewer setup for macOS (and Linux)
#
# Usage:
#   chmod +x setup.sh && ./setup.sh          # normal setup
#   ./setup.sh --skip-install                # check only, no auto-install
#   ./setup.sh --launch                      # run 'npm run dev' after setup
#
set -euo pipefail

# ─── Colours ─────────────────────────────────────────────────────────────────
CYAN='\033[0;36m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
GRAY='\033[0;37m'
BOLD='\033[1m'
RESET='\033[0m'

ok()   { echo -e "  ${GREEN}[OK]${RESET}  $*"; }
warn() { echo -e "  ${YELLOW}[!!]${RESET}  $*"; }
fail() { echo -e "  ${RED}[XX]${RESET}  $*"; }
info() { echo -e "  ${GRAY}[..]${RESET}  $*"; }
header() {
    local text="$*"
    local line
    line=$(printf '─%.0s' $(seq 1 ${#text}))
    echo ""
    echo -e "  ${CYAN}${text}${RESET}"
    echo -e "  ${CYAN}${line}${RESET}"
}

# ─── Args ────────────────────────────────────────────────────────────────────
SKIP_INSTALL=false
LAUNCH=false
for arg in "$@"; do
    case "$arg" in
        --skip-install) SKIP_INSTALL=true ;;
        --launch)       LAUNCH=true ;;
        -h|--help)
            echo "Usage: $0 [--skip-install] [--launch]"
            exit 0
            ;;
    esac
done

# ─── Detect OS ────────────────────────────────────────────────────────────────
OS="$(uname -s)"
ARCH="$(uname -m)"

# ─── Banner ───────────────────────────────────────────────────────────────────
echo ""
echo -e "  ${CYAN}╔═══════════════════════════════════════════════════╗${RESET}"
if [[ "$OS" == "Darwin" ]]; then
echo -e "  ${CYAN}║${RESET}  ${BOLD}AWS Security Findings Viewer — macOS Setup${RESET}   ${CYAN}║${RESET}"
else
echo -e "  ${CYAN}║${RESET}  ${BOLD}AWS Security Findings Viewer — Linux Setup${RESET}   ${CYAN}║${RESET}"
fi
echo -e "  ${CYAN}╚═══════════════════════════════════════════════════╝${RESET}"
echo ""
info "OS: $OS  Arch: $ARCH"

# ─── Script directory ────────────────────────────────────────────────────────
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# ─── Helper: get Node.js major version ───────────────────────────────────────
node_major() {
    node --version 2>/dev/null | sed 's/v\([0-9]*\).*/\1/'
}

command_exists() { command -v "$1" &>/dev/null; }

# ─── 1. Homebrew (macOS only) ────────────────────────────────────────────────
if [[ "$OS" == "Darwin" ]]; then
    header "Checking Homebrew"
    if command_exists brew; then
        ok "Homebrew $(brew --version | head -1 | awk '{print $2}') is installed."
    else
        warn "Homebrew is not installed."
        if [[ "$SKIP_INSTALL" == "true" ]]; then
            fail "Homebrew is required for automated dependency installation."
            fail "Install it manually: https://brew.sh  then re-run this script."
            exit 1
        fi
        echo ""
        echo -e "  ${YELLOW}Homebrew is the recommended package manager for macOS.${RESET}"
        read -r -p "  Install Homebrew now? [y/N] " answer
        if [[ "${answer,,}" == "y" ]]; then
            info "Installing Homebrew (this may take a few minutes)..."
            /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
            # Add Homebrew to PATH for Apple Silicon
            if [[ "$ARCH" == "arm64" ]]; then
                eval "$(/opt/homebrew/bin/brew shellenv)"
            fi
            ok "Homebrew installed."
        else
            fail "Homebrew installation skipped. Install Node.js 18+ manually from https://nodejs.org then re-run."
            exit 1
        fi
    fi
fi

# ─── 2. Node.js ──────────────────────────────────────────────────────────────
header "Checking Node.js (required: v18+)"
NODE_OK=false

if command_exists node; then
    NODE_MAJOR=$(node_major)
    NODE_VER=$(node --version)
    if [[ "$NODE_MAJOR" -ge 18 ]]; then
        ok "Node.js $NODE_VER meets the minimum requirement."
        NODE_OK=true
    else
        warn "Node.js $NODE_VER is installed but version 18+ is required."
        if [[ "$SKIP_INSTALL" == "true" ]]; then
            fail "Please upgrade Node.js to v18+ and re-run this script."
            exit 1
        fi
        # Upgrade via Homebrew (macOS) or nvm
        if [[ "$OS" == "Darwin" ]] && command_exists brew; then
            info "Upgrading Node.js via Homebrew..."
            brew upgrade node || brew install node
            hash -r
            NODE_MAJOR=$(node_major)
            NODE_VER=$(node --version)
            if [[ "$NODE_MAJOR" -ge 18 ]]; then
                ok "Node.js $NODE_VER ready."
                NODE_OK=true
            else
                fail "Upgrade may not have taken effect in this shell. Try: exec \$SHELL && ./setup.sh"
                exit 1
            fi
        else
            fail "Please upgrade Node.js to v18+ manually: https://nodejs.org/en/download"
            exit 1
        fi
    fi
else
    warn "Node.js is not installed."
    if [[ "$SKIP_INSTALL" == "true" ]]; then
        fail "Node.js 18+ is required. Visit https://nodejs.org/en/download"
        exit 1
    fi

    if [[ "$OS" == "Darwin" ]] && command_exists brew; then
        info "Installing Node.js LTS via Homebrew..."
        brew install node
        hash -r
        NODE_MAJOR=$(node_major)
        NODE_VER=$(node --version)
        if [[ "$NODE_MAJOR" -ge 18 ]]; then
            ok "Node.js $NODE_VER installed."
            NODE_OK=true
        else
            fail "Node.js was installed but the shell PATH needs refreshing."
            fail "Run: exec \$SHELL && ./setup.sh"
            exit 1
        fi
    elif command_exists apt-get; then
        # Ubuntu / Debian
        info "Installing Node.js 20.x via NodeSource..."
        curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
        sudo apt-get install -y nodejs
        hash -r
        NODE_MAJOR=$(node_major)
        if [[ "$NODE_MAJOR" -ge 18 ]]; then
            ok "Node.js $(node --version) installed."
            NODE_OK=true
        fi
    elif command_exists dnf; then
        info "Installing Node.js via dnf module..."
        sudo dnf module install -y nodejs:20/common
        hash -r
        NODE_MAJOR=$(node_major)
        if [[ "$NODE_MAJOR" -ge 18 ]]; then
            ok "Node.js $(node --version) installed."
            NODE_OK=true
        fi
    else
        fail "No supported package manager found to auto-install Node.js."
        echo -e "  ${YELLOW}Install Node.js 18+ manually from: https://nodejs.org/en/download${RESET}"
        exit 1
    fi
fi

# ─── 3. npm ───────────────────────────────────────────────────────────────────
header "Checking npm"
if command_exists npm; then
    ok "npm $(npm --version) is available."
else
    fail "npm not found. It should be bundled with Node.js. Try: exec \$SHELL"
    exit 1
fi

# ─── 4. Git ───────────────────────────────────────────────────────────────────
header "Checking Git"
if command_exists git; then
    ok "$(git --version) is available."
else
    warn "Git is not installed (not required to run the app, but useful for updates)."
    if [[ "$OS" == "Darwin" ]] && command_exists brew && [[ "$SKIP_INSTALL" == "false" ]]; then
        read -r -p "  Install Git via Homebrew? [y/N] " answer
        if [[ "${answer,,}" == "y" ]]; then
            brew install git
            ok "Git $(git --version) installed."
        fi
    fi
fi

# ─── 5. AWS credential files ─────────────────────────────────────────────────
header "Checking AWS credential files"
AWS_DIR="$HOME/.aws"
AWS_CONFIG="$AWS_DIR/config"
AWS_CREDS="$AWS_DIR/credentials"

if [[ -f "$AWS_CONFIG" ]] || [[ -f "$AWS_CREDS" ]]; then
    ok "AWS credential files found in $AWS_DIR"
    if [[ -f "$AWS_CONFIG" ]]; then
        PROFILE_COUNT=$(grep -c '^\[' "$AWS_CONFIG" 2>/dev/null || echo 0)
        info "~/.aws/config contains $PROFILE_COUNT profile section(s)."
    fi
else
    warn "No AWS credential files found at $AWS_DIR"
    echo ""
    echo -e "  ${YELLOW}The app reads your existing AWS CLI profiles from:${RESET}"
    echo -e "    ${GRAY}• $AWS_CONFIG${RESET}"
    echo -e "    ${GRAY}• $AWS_CREDS${RESET}"
    echo ""
    echo -e "  ${YELLOW}To configure profiles, run one of:${RESET}"
    echo -e "    ${GRAY}aws configure                       # static key/secret${RESET}"
    echo -e "    ${GRAY}aws configure sso                   # SSO / Identity Center${RESET}"
    echo -e "    ${GRAY}aws configure --profile my-profile  # named profile${RESET}"
    echo ""
fi

# ─── 6. Xcode Command Line Tools (macOS — needed for native npm modules) ─────
if [[ "$OS" == "Darwin" ]]; then
    header "Checking Xcode Command Line Tools"
    if xcode-select -p &>/dev/null; then
        ok "Xcode CLT found at: $(xcode-select -p)"
    else
        warn "Xcode Command Line Tools not found."
        if [[ "$SKIP_INSTALL" == "false" ]]; then
            info "Installing Xcode Command Line Tools (required for native npm modules)..."
            xcode-select --install 2>/dev/null || true
            warn "A system dialog may have appeared — complete the installation, then re-run this script."
            exit 0
        fi
    fi
fi

# ─── 7. npm install ───────────────────────────────────────────────────────────
header "Installing npm dependencies"

if [[ ! -f "$SCRIPT_DIR/package.json" ]]; then
    fail "package.json not found in $SCRIPT_DIR"
    fail "Make sure you are running this script from the project root directory."
    exit 1
fi

info "Running npm install in $SCRIPT_DIR ..."
cd "$SCRIPT_DIR"
npm install
ok "npm install completed."

# ─── 8. Summary ───────────────────────────────────────────────────────────────
echo ""
echo -e "  ${GREEN}╔═══════════════════════════════════════════════════╗${RESET}"
echo -e "  ${GREEN}║              Setup complete!                      ║${RESET}"
echo -e "  ${GREEN}╚═══════════════════════════════════════════════════╝${RESET}"
echo ""
echo -e "  ${CYAN}Next steps:${RESET}"
echo -e "    ${BOLD}npm run dev${RESET}       Launch the app in development mode"
echo -e "    ${BOLD}npm run build${RESET}     Build installable packages (release/)"
echo ""

if [[ "$LAUNCH" == "true" ]]; then
    info "Launching development server..."
    cd "$SCRIPT_DIR"
    npm run dev
fi
