#!/usr/bin/env sh
set -eu

HASURA_ENDPOINT="${HASURA_ENDPOINT:-http://hasura:8080}"

until curl --silent --fail "${HASURA_ENDPOINT}/healthz" >/dev/null; do
  echo "Waiting for Hasura..."
  sleep 3
done

payload=$(jq -n --slurpfile metadata /metadata/metadata.json '{type:"replace_metadata",args:{allow_inconsistent_metadata:false,allow_warnings:false,metadata:$metadata[0]}}')

curl --silent --show-error --fail \
  -X POST "${HASURA_ENDPOINT}/v1/metadata" \
  -H "Content-Type: application/json" \
  -H "x-hasura-admin-secret: ${HASURA_ADMIN_SECRET}" \
  --data "$payload"

echo
echo "Hasura metadata applied successfully."
