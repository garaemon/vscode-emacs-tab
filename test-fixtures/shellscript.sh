#!/bin/bash
set -euo pipefail

FILES=(
    README.md
    package.json
)

# Print the message to the standard error.
log() {
    local message="$1"
    echo "${message}" >&2
}

show_usage() {
    cat <<LITERAL >&2
        literal {
  literal it's
LITERAL
    cat <<-'LITERAL' | sort
        literal {
  literal it's
	LITERAL
    echo "
        literal {
  literal it's
 literal"
    awk '
        literal {
  literal "
 literal'
    log "Done"
}

count_lines() {
    wc -l "$1" | {
        read -r count _
        echo "${count}"
    }
}

log "Counting"
count_lines "${FILES[0]}"
