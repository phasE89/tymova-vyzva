#!/usr/bin/env bash
# The "running game" of this case is a plain copy of the skeleton.
set -eu
cd "$(dirname "$0")/../../kostra"
tar --exclude=node_modules --exclude=.next --exclude=.local-db -cf - . | tar -xf - -C "$OLDPWD"
