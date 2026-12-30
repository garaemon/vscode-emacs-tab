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

# Run the command in the first argument.
run() {
    if [ "$#" -eq 0 ]; then
        echo "none"
        return 1
    elif [ "$1" = "all" ]
    then
        for file in "${FILES[@]}"; do
            if [ -f "${file}" ]; then
                count_lines "${file}"
            else # The file is optional.
                continue
            fi
        done
        while read -r line; do
            echo "${line}"
        done < README.md
    else
        case "$1" in
            -h | --help)
                show_usage
                ;;
            nested)
                case "$2" in
                    a) echo "a" ;;
                    b)
                        echo "b"
                        ;;
                esac
                ;;
            quiet) ;;
            *)
                echo "unknown"
                ;;
        esac
    fi
    if true; then echo "one line"; fi
    until false; do
        break
    done
}

# Print the names that are not in the list.
filter_names() {
    local count=$((1 << 2))
    if [ "${#FILES[@]}" -gt "${count}" ] &&
        [ -n "$1" ]; then
        echo "many: $(basename "$1")"
    fi
    printf '%s\n' "$1" |
        grep -v "a"
    grep -v \
        -e "b" "$1"
    find . -name '*.md' | while read -r name; do
        case "${name}" in *.md) continue ;; esac
        echo if "${name%%#*}"
    done
    (
        cd "$1" || exit 1
        ls
    )
}

run "$@"
filter_names "."
