#!/bin/sh
set -eu
repo=$(mktemp -d)
cd "$repo"
git init -q
printf 'export const ttl = 30;\n' > auth.ts
git add auth.ts
git -c user.name=Demo -c user.email=demo@example.org -c commit.gpgsign=false commit -qm 'Initial login'
printf 'export const ttl = 60;\n' > auth.ts
printf 'test login expiry\n' > login.test.ts
snoopy pause 'Check login expiry'
git add auth.ts
git -c user.name=Demo -c user.email=demo@example.org -c commit.gpgsign=false commit -qm 'Change expiry'
snoopy resume --diff
printf 'Disposable demo directory: %s\n' "$repo"
