#!/bin/sh
# Install the engineering skills into an agent's skills directory.
#
#   curl -fsSL https://raw.githubusercontent.com/danielgel/my-code-factory/main/install.sh | sh
#   curl -fsSL .../install.sh | sh -s -- --target codex
#   sh install.sh --project ~/code/my-app            # from a clone
#   sh install.sh --link                             # from a clone: symlinks, so `git pull` updates
#
# Run `sh install.sh --help` for every option.
#
# A skill directory this script did not install is never replaced or removed: it carries no
# marker file, so a same-named skill of your own is skipped with a warning unless --force.

set -eu

REPO="${ENGINEERING_SKILLS_REPO:-danielgel/my-code-factory}"
REF="${ENGINEERING_SKILLS_REF:-main}"
MARKER=".installed-by-engineering-skills"

usage() {
  cat <<'EOF'
Usage: install.sh [options] [skill ...]

Installs every skill (or only the named ones) into an agent's skills directory.

Where to install (default: --target claude):
  --target claude     ~/.claude/skills  (honours CLAUDE_CONFIG_DIR)
  --target codex      ~/.codex/skills   (honours CODEX_HOME)
  --target all        both of the above
  --project DIR       DIR/.claude/skills, for one repository (commit it to share with the team)
  --dest DIR          any directory, for another agent that reads SKILL.md folders

How:
  --link              symlink instead of copy (only from a local clone; `git pull` then updates)
  --force             also replace a same-named skill this script did not install
  --uninstall         remove the skills this script installed (named ones, or all)
  --list              print the available skills and exit
  -h, --help          this help

Environment:
  ENGINEERING_SKILLS_REPO   GitHub owner/repo to download from when piped (default: danielgel/my-code-factory)
  ENGINEERING_SKILLS_REF    branch or tag to download (default: main)
EOF
}

say() { printf '%s\n' "$*"; }
warn() { printf 'warning: %s\n' "$*" >&2; }
die() { printf 'error: %s\n' "$*" >&2; exit 1; }

targets=""
link=0
force=0
uninstall=0
list=0
names=""

while [ $# -gt 0 ]; do
  case "$1" in
    --target)
      [ $# -ge 2 ] || die "--target needs a value"
      case "$2" in
        claude) targets="$targets ${CLAUDE_CONFIG_DIR:-$HOME/.claude}/skills" ;;
        codex) targets="$targets ${CODEX_HOME:-$HOME/.codex}/skills" ;;
        all) targets="$targets ${CLAUDE_CONFIG_DIR:-$HOME/.claude}/skills ${CODEX_HOME:-$HOME/.codex}/skills" ;;
        *) die "unknown target '$2' (claude, codex, all; or use --dest DIR)" ;;
      esac
      shift 2 ;;
    --project)
      [ $# -ge 2 ] || die "--project needs a directory"
      [ -d "$2" ] || die "no such directory: $2"
      targets="$targets $(cd "$2" && pwd)/.claude/skills"
      shift 2 ;;
    --dest)
      [ $# -ge 2 ] || die "--dest needs a directory"
      targets="$targets $2"
      shift 2 ;;
    --link) link=1; shift ;;
    --force) force=1; shift ;;
    --uninstall) uninstall=1; shift ;;
    --list) list=1; shift ;;
    -h|--help) usage; exit 0 ;;
    -*) die "unknown option '$1' (see --help)" ;;
    *) names="$names $1"; shift ;;
  esac
done

# Destinations are a space-separated list (POSIX sh has no arrays), so a destination path
# containing a space is not supported.
[ -n "$targets" ] || targets="${CLAUDE_CONFIG_DIR:-$HOME/.claude}/skills"

# Find the skills: beside this script when run from a clone, otherwise download the repository.
src=""
case "$0" in
  *install.sh)
    here=$(cd "$(dirname "$0")" && pwd)
    [ -d "$here/skills" ] && src="$here/skills" ;;
esac

tmp=""
cleanup() { [ -n "$tmp" ] && rm -rf "$tmp"; }
trap cleanup EXIT INT TERM

if [ -z "$src" ]; then
  [ "$link" -eq 0 ] || die "--link needs a local clone (run install.sh from inside it)"
  case "$REPO" in OWNER/*) die "set ENGINEERING_SKILLS_REPO=<github-user>/<repo> (this copy was never pointed at its GitHub home)" ;; esac
  tmp=$(mktemp -d)
  url="https://codeload.github.com/$REPO/tar.gz/$REF"
  if command -v curl >/dev/null 2>&1 && curl -fsSL "$url" | tar -xz -C "$tmp" 2>/dev/null; then
    :
  elif command -v wget >/dev/null 2>&1 && wget -qO- "$url" | tar -xz -C "$tmp" 2>/dev/null; then
    :
  elif command -v git >/dev/null 2>&1 && git clone --quiet --depth 1 --branch "$REF" "https://github.com/$REPO.git" "$tmp/repo"; then
    :  # a private repository: git can use your stored credentials where a tarball URL cannot
  else
    die "could not download $REPO@$REF (needs curl or wget, or git for a private repository)"
  fi
  src=$(find "$tmp" -mindepth 2 -maxdepth 2 -type d -name skills | head -n 1)
  [ -n "$src" ] || die "downloaded $REPO@$REF but found no skills/ directory in it"
fi

available=$(cd "$src" && for d in */; do [ -f "$d/SKILL.md" ] && printf '%s\n' "${d%/}"; done)

if [ "$list" -eq 1 ]; then
  say "$available"
  exit 0
fi

if [ -z "$names" ]; then
  names=$available
else
  for n in $names; do
    printf '%s\n' "$available" | grep -qx "$n" || die "no skill named '$n' (see --list)"
  done
fi

for dest in $targets; do
  if [ "$uninstall" -eq 1 ]; then
    [ -d "$dest" ] || continue
    for n in $names; do
      if [ -L "$dest/$n" ] && [ "$(readlink "$dest/$n")" = "$src/$n" ]; then
        rm "$dest/$n"; say "removed $dest/$n"
      elif [ -f "$dest/$n/$MARKER" ]; then
        rm -rf "$dest/$n"; say "removed $dest/$n"
      elif [ -e "$dest/$n" ]; then
        warn "left $dest/$n: not installed by this script"
      fi
    done
    continue
  fi

  mkdir -p "$dest"
  installed=0
  for n in $names; do
    target="$dest/$n"
    if [ -e "$target" ] || [ -L "$target" ]; then
      ours=0
      [ -f "$target/$MARKER" ] && ours=1
      [ -L "$target" ] && [ "$(readlink "$target")" = "$src/$n" ] && ours=1
      if [ "$ours" -eq 0 ] && [ "$force" -eq 0 ]; then
        warn "skipped $target: a skill of that name exists and was not installed by this script (--force replaces it)"
        continue
      fi
      rm -rf "$target"
    fi
    if [ "$link" -eq 1 ]; then
      ln -s "$src/$n" "$target"
    else
      cp -R "$src/$n" "$target"
      printf 'Installed from %s. Re-run install.sh to update; --uninstall removes it.\n' "$REPO" > "$target/$MARKER"
    fi
    installed=$((installed + 1))
  done
  say "installed $installed skill(s) into $dest"
done

[ "$uninstall" -eq 1 ] || say "Start a new agent session to load them."
