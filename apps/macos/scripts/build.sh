#!/bin/bash
# Builds dist/Remix.app: one script for the hidden WebKit view, and the Swift host around it.
set -euo pipefail
cd "$(dirname "$0")/.."

mkdir -p dist/bundle dist/Remix.app/Contents/MacOS dist/Remix.app/Contents/Resources

bun build ./bootstrap/server.ts \
	--outfile=dist/bundle/server.js \
	--target=browser \
	--format=iife \
	--packages=bundle

cp host/Info.plist dist/Remix.app/Contents/Info.plist
cp host/server.html dist/Remix.app/Contents/Resources/server.html
cp dist/bundle/server.js dist/Remix.app/Contents/Resources/server.js

arch="$(uname -m)"
sdk="$(xcrun --sdk macosx --show-sdk-path)"
swiftc \
	-target "${arch}-apple-macosx14.0" \
	-sdk "$sdk" \
	-O \
	-whole-module-optimization \
	-framework Cocoa \
	-framework WebKit \
	-o dist/Remix.app/Contents/MacOS/Remix \
	host/Sources/main.swift

chmod +x dist/Remix.app/Contents/MacOS/Remix
echo "Built $(pwd)/dist/Remix.app"
