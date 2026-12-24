#!/bin/sh
# One picture of a model for its builder and its inspector.
# Usage: sh factory/look.sh <name>; the picture is $STREET_VIEW_VIEWS/<name>.jpg
set -e
flock "${TMPDIR:-/tmp}/street-view-look.lock" node trial/look.ts "$1" '1,1.6,7>3,2.5,0' | tr -d '\n ' | grep -o '"centimetres":\[[^]]*\]' || echo 'no camera'
node factory/sheet.ts "$1"
