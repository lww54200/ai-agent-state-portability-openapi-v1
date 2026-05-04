# AI Agent State Portability OpenAPI Specification v1

A public-ready, vendor-neutral OpenAPI 3.0 specification for securely exporting AI agent state from a host server.

This deliverable standardizes how an AI agent platform can let a user export:

- conversation memory and summaries
- learned preferences
- persistent agent/task state
- agent profile data
- non-secret tool-credential metadata
- optional embeddings index metadata

The design emphasizes explicit consent, scoped authorization, encryption to a receiving party, resumable transfer, digest verification, and auditability.

## Files

| File | Purpose |
|---|---|
| `openapi/ai-agent-state-portability.openapi.json` | Main OpenAPI 3.0.3 specification. |
| `examples/*.json` | Standalone request/response examples. |
| `tests/validate-openapi.js` | Dependency-free Node.js validator for structural checks. |
| `QUICKSTART.md` | Fast local validation and endpoint walkthrough. |
| `DELIVERABLE_SUMMARY.md` | Bounty-oriented summary of what is included. |
| `PROOF.md` | Test evidence and validation notes. |

## API Overview

### Authentication

The API uses OAuth 2.1-style delegated authorization with short-lived, scoped bearer tokens.

Endpoints:

- `POST /auth/authorize` — start an export authorization request with PKCE-style challenge and desired scopes.
- `POST /auth/token` — exchange an authorization code for a scoped access token.

Important scopes:

- `state.export:read`
- `state.export:create`
- `state.export:transfer`
- `state.export:verify`
- `state.export:delete`
- `state.export:audit`

### Discovery

Endpoints:

- `GET /.well-known/agent-state-portability` — public host metadata: spec version, auth URLs, export classes, encryption algorithms.
- `GET /state/classes` — authenticated list of exportable state classes.
- `GET /state/schema` — canonical state package schema for importers/exporters.

### State Serialization

Endpoints:

- `POST /state/exports` — create an export job.
- `GET /state/exports` — list export jobs.
- `GET /state/exports/{export_id}` — inspect job status and package manifest.
- `DELETE /state/exports/{export_id}` — cancel/delete an export and package.

The export job serializes requested state classes, applies redaction policy, encrypts the package for the recipient, and publishes a manifest with digests.

### Secure Transfer

Endpoints:

- `GET /state/exports/{export_id}/package` — download encrypted package; supports resumable Range requests.
- `POST /state/exports/{export_id}/transfer` — initiate server-side secure transfer to receiver-controlled HTTPS or signed URL destination.

Supported transfer methods:

- `https_put`
- `https_post`
- `s3_presigned_put`
- `gcs_signed_url`

### Verification and Audit

Endpoints:

- `POST /state/exports/{export_id}/verify` — receiver reports digest and receipt time; host marks verified when digest matches.
- `GET /audit/events` — retrieve export audit events.

## Core Data Models

### `CreateExportRequest`

Defines requested format, state classes, time range, redaction policy, recipient, encryption method, and consent receipt.

Key fields:

- `format`: `agent-state-bundle+json`, `agent-state-bundle+cbor`, or `agent-state-bundle+jsonl`
- `state_classes`: selected classes such as `conversation_memory`, `learned_preferences`, `persistent_state`
- `redaction_policy.mode`: `none`, `secrets_only`, `personal_data_minimized`, or `custom`
- `encryption.algorithm`: `HPKE-v1-X25519-AES256GCM`, `JWE-ECDH-ES-A256GCM`, or `age-v1-X25519`
- `recipient_public_key`: public key for recipient-only encryption
- `consent_receipt_id`: proof that the user approved export

### `ExportJob`

Tracks asynchronous serialization and encryption.

Statuses:

- `queued`
- `serializing`
- `encrypting`
- `ready`
- `transferring`
- `verified`
- `expired`
- `cancelled`
- `failed`

### `ExportManifest`

Describes the encrypted package without exposing raw state.

Includes:

- package version and format
- encryption algorithm/key id
- package digest
- byte size
- per-state-class counts and digests
- source host and creation timestamp

### `VerifyPackageRequest`

Receiver submits digest, receipt timestamp, optional receiver id, and optional signature over export id/digest/timestamp.

## Security Requirements Captured by the Spec

- Public discovery does not require authentication.
- State export requires explicit scoped authorization.
- Raw secrets and credential tokens are not exported; only credential metadata can be included.
- Export packages are encrypted to a recipient public key before transfer.
- Package integrity is represented with SHA digest metadata and HTTP `Digest` headers.
- Downloads should support HTTP Range for resumable transfer.
- Export packages have expiry timestamps and delete/cancel support.
- Audit events record consent, creation, download, transfer, verification, deletion, and failure.
- Server-side transfer requires receiver proof such as signature or mTLS-style channel trust.

## Example Flow

1. Receiver reads `/.well-known/agent-state-portability`.
2. Receiver starts `POST /auth/authorize` for export scopes.
3. User grants consent on host server.
4. Receiver exchanges authorization code through `POST /auth/token`.
5. Receiver calls `GET /state/classes` to display export options.
6. Receiver calls `POST /state/exports` with selected classes and recipient public key.
7. Host serializes, redacts, encrypts, and marks job `ready`.
8. Receiver downloads `/state/exports/{export_id}/package` or starts `/transfer`.
9. Receiver verifies digest using `/state/exports/{export_id}/verify`.
10. User or receiver can review `/audit/events`.

## Validation

Run:

```bash
node tests/validate-openapi.js
```

Expected output:

```text
PASS OpenAPI structure validated: openapi/ai-agent-state-portability.openapi.json
```

No external packages are required for validation.

## License

MIT for this reference specification/deliverable.
