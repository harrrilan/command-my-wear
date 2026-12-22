#!/bin/sh
set -eu
npm run build
# Publish only the static client. Never upload source, local config or model weights.
stage=$(mktemp -d)
cp -R dist/assets dist/garments dist/index.html "$stage/"
cd "$stage"
npx --yes vercel@latest link --project command-my-wear --yes

# Deploy the linked static directory.
npx --yes vercel@latest deploy --prod --yes
