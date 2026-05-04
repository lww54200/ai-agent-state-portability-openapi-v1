# Quickstart

## 1. Validate the OpenAPI file

From this directory:

```bash
node tests/validate-openapi.js
```

The validator is intentionally dependency-free. It parses the JSON OpenAPI file and checks important structural requirements: OpenAPI version, info, paths, security schemes, required endpoints, schemas, examples, and operation ids.

## 2. Inspect the specification

Main spec:

```text
openapi/ai-agent-state-portability.openapi.json
```

Use any OpenAPI 3.0-compatible viewer or import it into tools such as Swagger UI, Redoc, Stoplight, Postman, or Insomnia.

## 3. Walk through a typical export

### Discover host capabilities

```http
GET /.well-known/agent-state-portability HTTP/1.1
Host: api.example-agent-host.com
```

Example response: `examples/discovery-response.json`

### Request authorization

```http
POST /auth/authorize HTTP/1.1
Content-Type: application/json

{
  "client_id": "receiving-platform-123",
  "redirect_uri": "https://receiver.example/callback",
  "scope": "state.export:read state.export:create state.export:transfer state.export:verify",
  "state": "opaque-csrf-value",
  "code_challenge": "VxZcP0dYp6tR7Gf3bE1dQFcrS256Example",
  "code_challenge_method": "S256"
}
```

### Exchange token

```http
POST /auth/token HTTP/1.1
Content-Type: application/json

{
  "grant_type": "authorization_code",
  "client_id": "receiving-platform-123",
  "code": "spl_code_abc123",
  "redirect_uri": "https://receiver.example/callback",
  "code_verifier": "plain-secret-verifier-used-to-create-challenge"
}
```

### Create encrypted export

```http
POST /state/exports HTTP/1.1
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "format": "agent-state-bundle+json",
  "state_classes": ["conversation_memory", "learned_preferences", "persistent_state"],
  "redaction_policy": { "mode": "secrets_only" },
  "encryption": {
    "algorithm": "HPKE-v1-X25519-AES256GCM",
    "recipient_public_key": "u5GqExampleBase64UrlPublicKey",
    "key_id": "receiver-key-2026-05"
  },
  "recipient": {
    "type": "receiving_platform",
    "identifier": "receiver.example"
  },
  "consent_receipt_id": "consent_01HV7Q8ZKT"
}
```

Example request: `examples/create-export-request.json`

### Poll export status

```http
GET /state/exports/exp_01HV7Q9F8B4M2K6Y HTTP/1.1
Authorization: Bearer <access_token>
```

Example response: `examples/export-job-ready-response.json`

### Download package

```http
GET /state/exports/exp_01HV7Q9F8B4M2K6Y/package HTTP/1.1
Authorization: Bearer <access_token>
Range: bytes=0-1048575
```

### Verify receipt

```http
POST /state/exports/exp_01HV7Q9F8B4M2K6Y/verify HTTP/1.1
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "digest": {
    "alg": "sha-256",
    "value": "rPOY4DBase64UrlDigestExample"
  },
  "received_at": "2026-05-05T05:07:00+08:00",
  "receiver_id": "receiver.example",
  "signature": "receiver_sig_over_export_digest_timestamp"
}
```

## 4. Implementation notes for host servers

- Do not export raw API keys, OAuth refresh tokens, session cookies, private keys, or tool secrets.
- Encrypt package content before writing it to public/object storage.
- Expire package download URLs quickly.
- Include `Digest` headers on package responses.
- Honor delete/cancel requests where legally and operationally possible.
- Keep audit logs immutable enough for user accountability.
