#!/usr/bin/env node
const path = require('path');
const TOOLS_DIR = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(TOOLS_DIR, '..');

console.log('__filename:', __filename);
console.log('TOOLS_DIR:', TOOLS_DIR);
console.log('PROJECT_ROOT:', PROJECT_ROOT);

const loaderPath = path.join(PROJECT_ROOT, 'engine/utils/persona_loader.js');
console.log('Trying to load:', loaderPath);

try {
  const personaLoader = require(loaderPath);
  console.log('✅ Loaded persona_loader successfully');
} catch(e) {
  console.error('❌ Failed:', e.message);
}
