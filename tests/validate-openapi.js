#!/usr/bin/env node
/* Dependency-free structural validator for the AI Agent State Portability OpenAPI spec. */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const specPath = path.join(root, 'openapi', 'ai-agent-state-portability.openapi.json');

function fail(message) {
  console.error(`FAIL ${message}`);
  process.exit(1);
}

function assert(condition, message) {
  if (!condition) fail(message);
}

let spec;
try {
  spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
} catch (err) {
  fail(`Unable to parse JSON spec: ${err.message}`);
}

assert(/^3\.0\./.test(spec.openapi), 'openapi must be 3.0.x');
assert(spec.info && spec.info.title && spec.info.version, 'info.title and info.version are required');
assert(spec.paths && typeof spec.paths === 'object', 'paths object is required');
assert(spec.components && spec.components.schemas, 'components.schemas is required');
assert(spec.components.securitySchemes && spec.components.securitySchemes.OAuth2, 'OAuth2 security scheme is required');

const requiredPaths = [
  '/.well-known/agent-state-portability',
  '/auth/authorize',
  '/auth/token',
  '/state/classes',
  '/state/schema',
  '/state/exports',
  '/state/exports/{export_id}',
  '/state/exports/{export_id}/package',
  '/state/exports/{export_id}/transfer',
  '/state/exports/{export_id}/verify',
  '/audit/events'
];

for (const p of requiredPaths) {
  assert(spec.paths[p], `missing required path: ${p}`);
}

const requiredOperations = [
  ['/.well-known/agent-state-portability', 'get'],
  ['/auth/authorize', 'post'],
  ['/auth/token', 'post'],
  ['/state/classes', 'get'],
  ['/state/schema', 'get'],
  ['/state/exports', 'post'],
  ['/state/exports', 'get'],
  ['/state/exports/{export_id}', 'get'],
  ['/state/exports/{export_id}', 'delete'],
  ['/state/exports/{export_id}/package', 'get'],
  ['/state/exports/{export_id}/transfer', 'post'],
  ['/state/exports/{export_id}/verify', 'post'],
  ['/audit/events', 'get']
];

const operationIds = new Set();
for (const [p, method] of requiredOperations) {
  const op = spec.paths[p] && spec.paths[p][method];
  assert(op, `missing operation ${method.toUpperCase()} ${p}`);
  assert(op.operationId, `operationId required for ${method.toUpperCase()} ${p}`);
  assert(!operationIds.has(op.operationId), `duplicate operationId: ${op.operationId}`);
  operationIds.add(op.operationId);
  assert(op.responses && Object.keys(op.responses).length > 0, `responses required for ${method.toUpperCase()} ${p}`);
}

const requiredSchemas = [
  'PortabilityMetadata',
  'AuthorizationRequest',
  'AuthorizationResponse',
  'TokenRequest',
  'TokenResponse',
  'StateClass',
  'CreateExportRequest',
  'ExportJob',
  'ExportManifest',
  'CreateTransferRequest',
  'TransferJob',
  'VerifyPackageRequest',
  'VerifyPackageResponse',
  'AuditEvent',
  'Error'
];

for (const name of requiredSchemas) {
  assert(spec.components.schemas[name], `missing schema: ${name}`);
}

const createExport = spec.components.schemas.CreateExportRequest;
for (const field of ['format', 'state_classes', 'encryption', 'recipient', 'consent_receipt_id']) {
  assert(createExport.required.includes(field), `CreateExportRequest must require ${field}`);
}

const stateClasses = JSON.stringify(spec);
for (const term of ['conversation_memory', 'learned_preferences', 'persistent_state']) {
  assert(stateClasses.includes(term), `spec must mention ${term}`);
}
for (const term of ['HPKE-v1-X25519-AES256GCM', 'JWE-ECDH-ES-A256GCM', 'age-v1-X25519']) {
  assert(stateClasses.includes(term), `spec must mention encryption algorithm ${term}`);
}

assert(spec.components.examples && Object.keys(spec.components.examples).length >= 8, 'component examples should be included');

// Ensure standalone examples are parseable JSON.
const examplesDir = path.join(root, 'examples');
for (const filename of fs.readdirSync(examplesDir).filter(f => f.endsWith('.json'))) {
  try {
    JSON.parse(fs.readFileSync(path.join(examplesDir, filename), 'utf8'));
  } catch (err) {
    fail(`example ${filename} is invalid JSON: ${err.message}`);
  }
}

console.log(`PASS OpenAPI structure validated: ${path.relative(root, specPath)}`);
console.log(`PASS Checked ${requiredPaths.length} required paths, ${requiredOperations.length} operations, ${requiredSchemas.length} schemas.`);
console.log(`PASS Standalone examples parse successfully.`);
