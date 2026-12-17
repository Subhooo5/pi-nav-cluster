#!/bin/sh
# Fetches LVGL and builds ./cluster.
set -e
cd "$(dirname "$0")"
LVGL_TAG=v9.2.2
[ -d lvgl ] || git clone --depth 1 --branch "$LVGL_TAG" https://github.com/lvgl/lvgl.git lvgl
make -j"$(nproc)"
