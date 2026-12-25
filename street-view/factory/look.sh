#!/bin/sh
# One picture of a model for its builder and its inspector.
# Usage: sh factory/look.sh <name>; the picture is $STREET_VIEW_VIEWS/<name>.jpg
set -e
[ -f "trial/$1/model.ts" ] || { echo "trial/$1/model.ts does not exist: it was never written"; exit 1; }
flock "${TMPDIR:-/tmp}/street-view-look.lock" node trial/look.ts "$1" '1,1.6,7>3,2.5,0' | tr -d '\n ' | grep -o '"centimetres":\[[^]]*\]' || echo 'no camera'
node factory/sheet.ts "$1"
