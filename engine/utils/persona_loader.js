const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');
const Ajv = require('ajv');
const addFormats = require('ajv-formats');

const SCHEMA_PATH = path.join(__dirname, '../../schema/v1.0/persona.schema.json');
const schema = JSON.parse(fs.readFileSync(SCHEMA_PATH, 'utf8'));

const ajv = new Ajv({ allErrors: true, meta: true });
addFormats(ajv);
const validate = ajv.compile(schema);

function parseFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  if (filePath.endsWith('.yaml') || filePath.endsWith('.yml')) return yaml.load(content);
  if (filePath.endsWith('.json')) return JSON.parse(content);
  throw new Error('Unsupported file type (use .yaml, .yml, .json)');
}

function loadPersona(filePath) {
  try {
    const persona = parseFile(filePath);
    const valid = validate(persona);
    if (!valid) {
      const errors = validate.errors.map(err => `${err.instancePath || '/'} ${err.message}`).join('; ');
      throw new Error(`Validation failed: ${errors}`);
    }
    return persona;
  } catch (err) {
    throw new Error(`Failed to load persona: ${err.message}`);
  }
}

module.exports = { loadPersona, parseFile };
