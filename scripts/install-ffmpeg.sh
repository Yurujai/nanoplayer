#!/usr/bin/env bash
# Installs ffmpeg on a GitHub runner. The download once hung for over ten
# minutes: it gets a limit and three tries. The installation itself is not cut
# short, as that would leave dpkg half configured.
set -euo pipefail
packages=(ffmpeg fonts-dejavu-core)

for try in 1 2 3; do
  if sudo timeout 120 apt-get update \
    && sudo timeout 180 apt-get install -y --download-only "${packages[@]}"; then
    break
  fi
  echo "Download failed or timed out (try $try of 3)"
done

sudo apt-get install -y "${packages[@]}"
