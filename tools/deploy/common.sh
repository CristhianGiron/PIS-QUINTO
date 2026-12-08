#!/usr/bin/env bash
set -euo pipefail
DEPLOY_TOOLS=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
PROJECT_ROOT=$(cd -- "$DEPLOY_TOOLS/../.." && pwd)
SSH_HOST=${SSH_HOST:-72.61.10.74}
SSH_USER=${SSH_USER:-_2627_PC01}
[[ "$SSH_HOST" =~ ^[a-zA-Z0-9.-]+$ && "$SSH_USER" == _2627_PC01 ]] || exit 2
SSH_OPTIONS=(-F /dev/null -o BatchMode=yes -o StrictHostKeyChecking=yes -o ConnectTimeout=15)
if [[ -n ${SSH_IDENTITY:-} ]]; then
  SSH_OPTIONS+=(-o IdentitiesOnly=yes -i "$SSH_IDENTITY")
fi
if [[ -n ${SSH_KNOWN_HOSTS:-} ]]; then
  SSH_OPTIONS+=(-o "UserKnownHostsFile=$SSH_KNOWN_HOSTS")
fi
remote() { ssh "${SSH_OPTIONS[@]}" "$SSH_USER@$SSH_HOST" "$@"; }
