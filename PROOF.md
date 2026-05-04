# Proof / Test Evidence

## Local validation command

Executed from:

```text
C:\Users\Pc\.openclaw\workspace\ai-agent-state-portability-openapi-v1
```

Command:

```bash
node tests/validate-openapi.js
```

Observed output:

```text
PASS OpenAPI structure validated: openapi\ai-agent-state-portability.openapi.json
PASS Checked 11 required paths, 13 operations, 15 schemas.
PASS Standalone examples parse successfully.
```

## What the validator checks

The dependency-free validator confirms:

- the spec parses as JSON
- `openapi` is `3.0.x`
- `info.title` and `info.version` exist
- `paths` and `components.schemas` exist
- OAuth2 security scheme exists
- all required endpoint paths are present
- all required HTTP operations are present
- each operation has a unique `operationId`
- each operation has response definitions
- all required schemas are present
- `CreateExportRequest` requires core fields for format, selected state classes, encryption, recipient, and consent receipt
- the spec includes required state classes: `conversation_memory`, `learned_preferences`, `persistent_state`
- the spec includes secure encryption algorithm options
- OpenAPI component examples are present
- standalone files in `examples/` parse as JSON

## Required endpoint coverage validated

- `GET /.well-known/agent-state-portability`
- `POST /auth/authorize`
- `POST /auth/token`
- `GET /state/classes`
- `GET /state/schema`
- `POST /state/exports`
- `GET /state/exports`
- `GET /state/exports/{export_id}`
- `DELETE /state/exports/{export_id}`
- `GET /state/exports/{export_id}/package`
- `POST /state/exports/{export_id}/transfer`
- `POST /state/exports/{export_id}/verify`
- `GET /audit/events`

## Notes

No external packages, external code execution, secrets, GitHub publishing, or AIUNION claim submission were used.
