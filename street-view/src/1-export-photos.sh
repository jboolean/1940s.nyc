#!/bin/bash
# Exports one Manhattan block's 1940 photos from the production database.
# Usage: src/1-export-photos.sh <block> [lots]
# With lots, for example 61,62,63, only their main exposures are exported.
# Photos without a location are exported too.
# Set STREET_VIEW_DB to a SQLite copy to read that instead.
set -euo pipefail

BLOCK=${1:?Pass a Manhattan tax block number, for example 621}
LOTS=${2:-}

if [ -n "${STREET_VIEW_DB:-}" ]; then
  exec node "$(dirname "$0")/exportFromCopy.ts" "$BLOCK" $LOTS
fi

OUT_DIR="$(dirname "$0")/../data/block-$BLOCK"
mkdir -p "$OUT_DIR"

param() {
  aws ssm get-parameter --name "fourtiesnyc-production-db-$1" \
    --query Parameter.Value --output text --with-decryption
}

PGOPTIONS='-c default_transaction_read_only=on -c statement_timeout=30000' \
PGPASSWORD=$(param password) \
psql --host "$(param host)" \
  --port "$(param port)" \
  --username "$(param username)" \
  --dbname "$(param database)" \
  --no-psqlrc --quiet --tuples-only --no-align \
  --set ON_ERROR_STOP=1 --set block="$BLOCK" --set lots="$LOTS" \
  > "$OUT_DIR/photos.json.part" <<'SQL'
SELECT jsonb_pretty(coalesce(jsonb_agg(photo ORDER BY lot, identifier), '[]'))
FROM (
  SELECT
    p.identifier,
    p.block,
    p.lot::float AS lot,
    a.address,
    p.bldg_number_start AS "buildingNumberStart",
    p.bldg_number_end AS "buildingNumberEnd",
    -- The Bowery has no "Street" in its name.
    CASE p.street_name WHEN 'Bowery Street' THEN 'Bowery' ELSE p.street_name END AS street,
    g.lng_lat[0] AS lng,
    g.lng_lat[1] AS lat,
    g.method AS "locationMethod"
  FROM photos p
    LEFT JOIN effective_addresses_view a USING (identifier)
    LEFT JOIN effective_geocodes_view g USING (identifier)
  WHERE p.borough = 'Manhattan'
    AND p.collection = '1940'
    AND p.block = :'block'::int
    AND NOT p.is_outtake
    AND (:'lots' = '' OR (
      p.lot = ANY (string_to_array(:'lots', ',')::numeric[])
      AND p.identifier !~ '[a-z]$'
    ))
) photo;
SQL

mv "$OUT_DIR/photos.json.part" "$OUT_DIR/photos.json"
