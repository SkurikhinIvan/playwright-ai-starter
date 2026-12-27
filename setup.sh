#!/usr/bin/env bash
# One-command setup for macOS and Linux:
#   ./setup.sh                 install everything needed to run the tests
#   ./setup.sh --with-branded  also install real Microsoft Edge and Google Chrome
#   ./setup.sh --with-k6       also install k6, for load tests (npm run load)
#
# Required (installed automatically): Node.js 22.18+, project packages, test browsers
# (plus browser system libraries on Linux).
# Optional (checked, and offered when possible): Git, VS Code Playwright extension.
set -euo pipefail
cd "$(dirname "$0")"

WITH_BRANDED=false
WITH_K6=false
for arg in "$@"; do
  [ "$arg" = "--with-branded" ] && WITH_BRANDED=true
  [ "$arg" = "--with-k6" ] && WITH_K6=true
done

ok()   { echo "  ✓ $*"; }
info() { echo "→ $*"; }
note() { echo "  ! $*"; }

node_ok() {
  command -v node >/dev/null 2>&1 &&
    node -e 'const [a,b]=process.versions.node.split(".").map(Number);process.exit(a>22||(a===22&&b>=18)?0:1)'
}

echo "== playwright-ai-starter setup =="
NODE_INSTALLED=false

# ---------------------------------------------------------------- 1. Node.js
# Make Homebrew visible even when this runs outside a normal terminal (e.g. VS Code Code Runner).
for brew_bin in /opt/homebrew/bin/brew /usr/local/bin/brew; do
  [ -x "$brew_bin" ] && eval "$("$brew_bin" shellenv)" && break
done
# Make nvm visible if it is installed.
export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
# shellcheck disable=SC1091
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh" >/dev/null 2>&1 || true

# Put an already-installed Node 22 first, ahead of any older Node.
use_brew_node22() {
  if command -v brew >/dev/null 2>&1; then
    local prefix
    prefix="$(brew --prefix node@22 2>/dev/null || true)"
    [ -n "$prefix" ] && [ -x "$prefix/bin/node" ] && export PATH="$prefix/bin:$PATH"
  fi
  return 0
}
node_ok || use_brew_node22

if node_ok; then
  ok "Node.js $(node -v)"
else
  command -v node >/dev/null 2>&1 && note "Found Node.js $(node -v) at $(command -v node), but 22.18+ is needed."
  info "Installing Node.js 22..."
  if [[ "$OSTYPE" == darwin* ]] && command -v brew >/dev/null 2>&1; then
    brew install node@22
    use_brew_node22
  else
    # nvm installs Node in your home folder; no admin rights or Homebrew needed.
    if [ ! -s "$NVM_DIR/nvm.sh" ]; then
      curl -fsSL https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh | bash
    fi
    # shellcheck disable=SC1091
    . "$NVM_DIR/nvm.sh"
    nvm install 22
    nvm use 22
    nvm alias default 22 >/dev/null  # new terminals use Node 22 too
  fi
  if ! node_ok; then
    echo "  ✗ Node.js 22 is installed but not being picked up. Node versions on your PATH:"
    which -a node 2>/dev/null | while read -r n; do echo "      $n  ($("$n" -v 2>/dev/null))"; done
    echo "    Fix: open a new terminal and run ./setup.sh again, or install Node 22 from https://nodejs.org"
    exit 1
  fi
  ok "Node.js $(node -v)"
  NODE_INSTALLED=true
fi

# If your normal terminal would still use an older Node, offer to fix that permanently.
if [[ "$OSTYPE" == darwin* ]] && command -v brew >/dev/null 2>&1 && command -v zsh >/dev/null 2>&1; then
  node22_bin="$(brew --prefix node@22 2>/dev/null)/bin"
  login_node="$(zsh -lic 'node -v' 2>/dev/null | tail -1 || true)"
  if [ -x "$node22_bin/node" ] && ! [[ "$login_node" =~ ^v(2[2-9]|[3-9][0-9])\. ]]; then
    note "New terminals would use Node ${login_node:-<none>}, not Node 22."
    read -r -p "    Add Node 22 to your PATH in ~/.zshrc? (Y/n) " fix_path || fix_path=y
    if [[ ! "${fix_path:-y}" =~ ^[Nn] ]]; then
      echo "export PATH=\"$node22_bin:\$PATH\"  # added by playwright-ai-starter setup" >>"$HOME/.zshrc"
      ok "Added. Open a NEW terminal before running npm commands."
    fi
  fi
fi

# ---------------------------------------------------------------- 2. Packages + browsers
info "Installing project packages and test browsers (first time: a few minutes)..."
if [ -f package-lock.json ]; then npm ci; else npm install; fi
# npm install already triggers the browser download (scripts/postinstall.mjs);
# this makes sure they are there even if that step was skipped.
npx playwright install chromium firefox webkit
ok "Project packages and test browsers"

if [[ "$OSTYPE" == linux* ]]; then
  info "Installing browser system libraries (may ask for your password)..."
  sudo npx playwright install-deps || note "Could not install system libraries. Run later: sudo npx playwright install-deps"
fi

if $WITH_BRANDED; then
  info "Installing Microsoft Edge and Google Chrome (may ask for your password)..."
  npx playwright install msedge chrome || note "Could not install Edge/Chrome. Run later: npx playwright install msedge chrome"
fi

if $WITH_K6; then
  info "Installing k6 for load tests..."
  npm run -s load:install || note "Could not install k6. Run later: npm run load:install"
fi

# ---------------------------------------------------------------- 3. Optional tools
echo "Optional tools:"
if command -v git >/dev/null 2>&1; then ok "Git $(git --version | awk '{print $3}')"
else note "Git not found (needed to clone and for commit checks). macOS: xcode-select --install   Linux: sudo apt install git"; fi

if command -v code >/dev/null 2>&1; then
  for ext in ms-playwright.playwright dbaeumer.vscode-eslint esbenp.prettier-vscode; do
    code --install-extension "$ext" >/dev/null 2>&1 || true
  done
  ok "VS Code extensions (Playwright, ESLint, Prettier)"
else
  note "VS Code command line not found: install the Playwright extension from VS Code's Extensions view."
fi

# ---------------------------------------------------------------- 4. Final check
echo
if node scripts/preflight.mjs; then ok "Everything needed to run tests is installed."; else exit 1; fi
npm run -s doctor || true

if [ ! -f .env ]; then
  echo
  read -r -p "Connect your own website now? (y/N) " answer || answer=n
  [[ "${answer:-n}" =~ ^[Yy] ]] && npm run -s setup
fi
echo
echo "== Setup finished =="
if $NODE_INSTALLED; then node scripts/next-steps.mjs --restart-editor; else node scripts/next-steps.mjs; fi
