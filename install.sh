#!/bin/sh
# Install the engineering skills into an agent's skills directory. A full install into a
# Claude Code location also installs the agents (agents/) and slash commands (commands/).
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
# Agents and commands are single files, so the ones this script installed are listed in a
# marker file beside them, and the same rule applies.

set -eu

REPO="${ENGINEERING_SKILLS_REPO:-danielgel/my-code-factory}"
REF="${ENGINEERING_SKILLS_REF:-main}"
MARKER=".installed-by-engineering-skills"

usage() {
  cat <<'EOF'
Usage: install.sh [options] [skill ...]

Installs every skill (or only the named ones) into an agent's skills directory.

When no skill is named and the destination is a Claude Code location (--target claude or
--project), the agents and slash commands are installed too, into the agents/ and commands/
directories beside skills/. The team and game design pipelines need them.

Where to install (default: --target claude):
  --target claude     ~/.claude/skills  (honours CLAUDE_CONFIG_DIR)
  --target codex      ~/.codex/skills   (honours CODEX_HOME)
  --target all        both of the above
  --project DIR       DIR/.claude/skills, for one repository (commit it to share with the team)
  --dest DIR          any directory, for another agent that reads SKILL.md folders

How:
  --link              symlink instead of copy (only from a local clone; `git pull` then updates)
  --skills-only       do not install the agents and commands
  --force             also replace a same-named skill, agent or command this script did not install
  --uninstall         remove what this script installed (the named skills, or everything)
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
claude_dests=""
skills_only=0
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
        claude)
          targets="$targets ${CLAUDE_CONFIG_DIR:-$HOME/.claude}/skills"
          claude_dests="$claude_dests ${CLAUDE_CONFIG_DIR:-$HOME/.claude}/skills" ;;
        codex) targets="$targets ${CODEX_HOME:-$HOME/.codex}/skills" ;;
        all)
          targets="$targets ${CLAUDE_CONFIG_DIR:-$HOME/.claude}/skills ${CODEX_HOME:-$HOME/.codex}/skills"
          claude_dests="$claude_dests ${CLAUDE_CONFIG_DIR:-$HOME/.claude}/skills" ;;
        *) die "unknown target '$2' (claude, codex, all; or use --dest DIR)" ;;
      esac
      shift 2 ;;
    --project)
      [ $# -ge 2 ] || die "--project needs a directory"
      [ -d "$2" ] || die "no such directory: $2"
      targets="$targets $(cd "$2" && pwd)/.claude/skills"
      claude_dests="$claude_dests $(cd "$2" && pwd)/.claude/skills"
      shift 2 ;;
    --dest)
      [ $# -ge 2 ] || die "--dest needs a directory"
      targets="$targets $2"
      shift 2 ;;
    --link) link=1; shift ;;
    --skills-only) skills_only=1; shift ;;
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
if [ -z "$targets" ]; then
  targets="${CLAUDE_CONFIG_DIR:-$HOME/.claude}/skills"
  claude_dests=$targets
fi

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

# Agents and commands go with a full install only: a named skill is installed alone.
extras=0
if [ -z "$names" ] && [ "$skills_only" -eq 0 ]; then extras=1; fi
root=$(dirname "$src")

# Copy or link every .md file of a source directory into a destination directory.
# $1 = source directory, $2 = destination directory, $3 = what to call them.
install_files() {
  fsrc=$1
  fdest=$2
  [ -d "$fsrc" ] || return 0
  mkdir -p "$fdest"
  flist="$fdest/$MARKER"
  fcount=0
  for f in "$fsrc"/*.md; do
    [ -f "$f" ] || continue
    b=$(basename "$f")
    t="$fdest/$b"
    if [ -e "$t" ] || [ -L "$t" ]; then
      ours=0
      if [ -f "$flist" ] && grep -qxF "$b" "$flist"; then ours=1; fi
      if [ -L "$t" ] && [ "$(readlink "$t")" = "$f" ]; then ours=1; fi
      if [ "$ours" -eq 0 ] && [ "$force" -eq 0 ]; then
        warn "skipped $t: a file of that name exists and was not installed by this script (--force replaces it)"
        continue
      fi
      rm -rf "$t"
    fi
    if [ "$link" -eq 1 ]; then
      ln -s "$f" "$t"
    else
      cp "$f" "$t"
      if [ ! -f "$flist" ] || ! grep -qxF "$b" "$flist"; then printf '%s\n' "$b" >> "$flist"; fi
    fi
    fcount=$((fcount + 1))
  done
  say "installed $fcount $3 into $fdest"
}

# Remove the files install_files put in a destination directory: the ones named in its
# marker file, and symlinks that point back into the source directory.
# $1 = source directory, $2 = destination directory.
remove_files() {
  fsrc=$1
  fdest=$2
  [ -d "$fdest" ] || return 0
  flist="$fdest/$MARKER"
  if [ -f "$flist" ]; then
    while IFS= read -r b; do
      case "$b" in ''|*/*|.*) continue ;; esac
      if [ -f "$fdest/$b" ] && [ ! -L "$fdest/$b" ]; then
        rm "$fdest/$b"
        say "removed $fdest/$b"
      fi
    done < "$flist"
    rm "$flist"
  fi
  [ -d "$fsrc" ] || return 0
  for f in "$fsrc"/*.md; do
    [ -f "$f" ] || continue
    t="$fdest/$(basename "$f")"
    if [ -L "$t" ] && [ "$(readlink "$t")" = "$f" ]; then
      rm "$t"
      say "removed $t"
    elif [ -e "$t" ]; then
      warn "left $t: not installed by this script"
    fi
  done
  return 0
}

if [ -z "$names" ]; then
  names=$available
else
  for n in $names; do
    printf '%s\n' "$available" | grep -qx "$n" || die "no skill named '$n' (see --list)"
  done
fi

for dest in $targets; do
  # A Claude Code location has agents/ and commands/ beside skills/.
  base=""
  if [ "$extras" -eq 1 ]; then
    case " $claude_dests " in *" $dest "*) base=${dest%/skills} ;; esac
  fi

  if [ "$uninstall" -eq 1 ]; then
    if [ -n "$base" ]; then
      remove_files "$root/agents" "$base/agents"
      remove_files "$root/commands" "$base/commands"
    fi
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
    if [ -f "$src/$n/package.json" ]; then
      say "note: $n has a Node dependency: run 'npm ci' in $target before its first use"
    fi
  done
  say "installed $installed skill(s) into $dest"
  if [ -n "$base" ]; then
    install_files "$root/agents" "$base/agents" "agent(s)"
    install_files "$root/commands" "$base/commands" "command(s)"
  fi
done

[ "$uninstall" -eq 1 ] || say "Start a new agent session to load them."
