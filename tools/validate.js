#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');
const Ajv = require('ajv');
const addFormats = require('ajv-formats');

const SCHEMA_PATH = path.join(__dirname, '../schema/v1.0/persona.schema.json');

// Load schema
const schema = JSON.parse(fs.readFileSync(SCHEMA_PATH, 'utf8'));
const ajv = new Ajv({ allErrors: true, meta: true });
addFormats(ajv);
const validate = ajv.compile(schema);

// Parse file (YAML or JSON)
function parseFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  if (filePath.endsWith('.yaml') || filePath.endsWith('.yml')) {
    return yaml.load(content);
  } else if (filePath.endsWith('.json')) {
    return JSON.parse(content);
  }
  throw new Error('Unsupported file type (use .yaml, .yml, .json)');
}

// Main validation
const filePath = process.argv[2];
if (!filePath) {
  console.error('Usage: node validate.js <persona-file>');
  process.exit(1);
}

try {
  const persona = parseFile(filePath);
  const valid = validate(persona);
  if (valid) {
    console.log(`✅ ${filePath} is valid v1.0 persona`);
  } else {
    console.error(`❌ ${filePath} validation failed:`);
    validate.errors.forEach(err => {
      console.error(`  - ${err.instancePath || '/'} ${err.message}`);
    });
    process.exit(1);
  }
} catch (err) {
  console.error(`Error: ${err.message}`);
  process.exit(1);
}
