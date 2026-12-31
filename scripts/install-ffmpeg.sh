#!/usr/bin/env bash
# Installs ffmpeg on a GitHub runner, keeping its packages in a folder that the
# workflow caches: Ubuntu's servers sometimes take ten minutes to send them.
#
#   install-ffmpeg.sh <folder>
set -euo pipefail
folder=$1
packages=(ffmpeg fonts-dejavu-core)
mkdir -p "$folder"
shopt -s nullglob

saved=("$folder"/*.deb)
if ((${#saved[@]})); then
  if sudo apt-get install -y --no-download "${saved[@]}"; then
    echo "Installed from the cache"
    exit 0
  fi
  echo "The cached packages do not fit this image: downloading them"
fi

# Only the download has a limit: cutting the installation short would leave dpkg
# half configured.
for try in 1 2 3; do
  if sudo timeout 120 apt-get update \
    && sudo timeout 180 apt-get install -y --download-only "${packages[@]}"; then
    break
  fi
  echo "Download failed or timed out (try $try of 3)"
done

# apt may be set to delete each package once installed.
sudo apt-get install -y -o APT::Keep-Downloaded-Packages=true "${packages[@]}"
downloaded=(/var/cache/apt/archives/*.deb)
if ((${#downloaded[@]})); then cp "${downloaded[@]}" "$folder"/; fi
