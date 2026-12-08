#!/bin/bash
set -e

echo "=== Building Expo static files ==="
node scripts/build.js

echo "=== Building server ==="
npx esbuild server/index.ts --platform=node --packages=external --bundle --format=esm --outdir=server_dist

echo "=== Build complete ==="
