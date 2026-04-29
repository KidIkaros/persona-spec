#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');

// Project root: two levels up from tools/cli/
const TOOLS_DIR = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(TOOLS_DIR, '..', '..');

// Load modules using resolved paths
const personaLoader = require(path.join(PROJECT_ROOT, 'engine/utils/persona_loader'));
const personaBase = require(path.join(PROJECT_ROOT, 'engine/core/persona_base'));
const memory = require(path.join(PROJECT_ROOT, 'engine/core/memory/index'));
const portability = require(path.join(PROJECT_ROOT, 'engine/core/portability/index'));
const safety = require(path.join(PROJECT_ROOT, 'engine/core/safety/index'));

const { loadPersona } = personaLoader;
const { extractPersonaVector } = personaBase;
const { AlignmentValidator } = safety;

const args = process.argv.slice(2);
const command = args[0];

// Resolve file path: if relative, try project root first, then cwd
function resolveFilePath(filePath) {
  if (path.isAbsolute(filePath)) return filePath;
  // Try project root first
  const projectPath = path.join(PROJECT_ROOT, filePath);
  if (fs.existsSync(projectPath)) return projectPath;
  // Fall back to cwd
  return path.resolve(filePath);
}

function showHelp() {
  console.log(`
Persona Spec CLI v1.0.0
Usage: persona <command> [options]

Commands:
  validate <file>        Validate a persona YAML/JSON file
  create <name>         Create a new persona
  vector <file>          Extract persona vector
  align <file>           Run alignment checks
`);
}

async function validateCommand(filePath) {
  try {
    const resolvedPath = resolveFilePath(filePath);
    const persona = loadPersona(resolvedPath);
    console.log(`✅ ${filePath} is valid v1.0 persona`);
    console.log(`   Name: ${persona.metadata.name}`);
  } catch (err) {
    console.error(`❌ Validation failed: ${err.message}`);
    process.exit(1);
  }
}

function createCommand(name) {
  const persona = {
    id: require('crypto').randomUUID(),
    version: '1.0.0',
    metadata: {
      name: name || 'New Persona',
      alias: (name || 'new-persona').toLowerCase().replace(/\s+/g, '-'),
      created_at: new Date().toISOString(),
      content_rating: 'SFW',
      license: 'MIT'
    },
    traits: {
      big_five: { openness: 0.5, conscientiousness: 0.5, extraversion: 0.5, agreeableness: 0.5, neuroticism: 0.5 }
    },
    capabilities: []
  };
  const fileName = `${(name || 'new-persona').toLowerCase().replace(/\s+/g, '-')}.yaml`;
  fs.writeFileSync(fileName, yaml.dump(persona, { lineWidth: 120 }));
  console.log(`✅ Created ${fileName}`);
}

function vectorCommand(filePath) {
  try {
    const resolvedPath = resolveFilePath(filePath);
    const { vector, bigFive } = extractPersonaVector(resolvedPath);
    console.log('Persona Vector (first 10 dimensions):', Array.from(vector.slice(0, 10)).join(', '));
    console.log('Big Five Traits:', bigFive);
  } catch (err) {
    console.error(`❌ Failed: ${err.message}`);
    process.exit(1);
  }
}

function alignCommand(filePath) {
  try {
    const resolvedPath = resolveFilePath(filePath);
    const persona = loadPersona(resolvedPath);
    const validator = new AlignmentValidator();
    const result = validator.validatePersona(persona);
    console.log(`\nAlignment Check Results:`);
    console.log(`  Valid: ${result.valid}`);
    console.log(`  Passed: ${result.summary.passed}/${result.summary.total}`);
  } catch (err) {
    console.error(`❌ Alignment check failed: ${err.message}`);
    process.exit(1);
  }
}

(async () => {
  if (!command || command === '--help' || command === '-h') {
    showHelp(); return;
  }
  switch(command) {
    case 'validate': await validateCommand(args[1]); break;
    case 'create': createCommand(args[1]); break;
    case 'vector': vectorCommand(args[1]); break;
    case 'align': alignCommand(args[1]); break;
    default:
      console.error(`Unknown command: ${command}`);
      showHelp(); process.exit(1);
  }
})();
