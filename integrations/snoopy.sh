# Source in Bash or Zsh. Remove with "unset -f snoopy_switch".
snoopy_switch() {
  if [ "$#" -ne 1 ]; then
    printf '%s\n' 'Usage: snoopy_switch branch' >&2
    return 2
  fi
  printf '%s' 'Next step on the current branch (empty cancels): '
  local snoopy_note
  IFS= read -r snoopy_note || return 1
  [ -n "$snoopy_note" ] || return 1
  printf '%s\n' "$snoopy_note" | snoopy pause && git switch -- "$1"
}
