#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');

const SCHEMA_DIR = path.join(__dirname, '../schema');

// Stub migration logic (extend for future versions)
const migrations = {
  '1.0.0': (persona) => persona, // No-op for v1.0
};

function parseFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  if (filePath.endsWith('.yaml') || filePath.endsWith('.yml')) return yaml.load(content);
  if (filePath.endsWith('.json')) return JSON.parse(content);
  throw new Error('Unsupported file type');
}

function serializeFile(filePath, data) {
  if (filePath.endsWith('.yaml') || filePath.endsWith('.yml')) return yaml.dump(data, { lineWidth: 120 });
  if (filePath.endsWith('.json')) return JSON.stringify(data, null, 2);
  throw new Error('Unsupported file type');
}

const [,, filePath, targetVersion] = process.argv;
if (!filePath || !targetVersion) {
  console.error('Usage: node migrate.js <persona-file> <target-version>');
  process.exit(1);
}

try {
  const persona = parseFile(filePath);
  const currentVersion = persona.version;
  if (!migrations[targetVersion]) throw new Error(`No migration path to ${targetVersion}`);
  const migrated = migrations[targetVersion](persona);
  migrated.version = targetVersion;
  const outputPath = filePath.replace(/\.(yaml|yml|json)$/, `-migrated-${targetVersion}.$1`);
  fs.writeFileSync(outputPath, serializeFile(filePath, migrated));
  console.log(`✅ Migrated ${filePath} to v${targetVersion}: ${outputPath}`);
} catch (err) {
  console.error(`Migration failed: ${err.message}`);
  process.exit(1);
}
