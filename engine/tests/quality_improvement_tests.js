const path = require('path');
const fs = require('fs');
const PROJECT_ROOT = '/media/mo/BUENO/CascadeProjects/persona';

console.log('\n=== Phase 8: Quality Improvement Tests ===\n');

const personaBase = require(path.join(PROJECT_ROOT, 'engine/core/persona_base'));
const PersonaRegistry = require(path.join(PROJECT_ROOT, 'ecosystem/persona_registry'));
const { PersonaMemory } = require(path.join(PROJECT_ROOT, 'engine/core/memory/index'));

let passed = 0, failed = 0;

function assert(condition, testName) {
  if (condition) { console.log(`✅ ${testName}`); passed++; }
  else { console.error(`❌ ${testName}`); failed++; }
}

// Setup
const REGISTRY_PATH = path.join(PROJECT_ROOT, 'ecosystem/test-registry.json');
try { fs.unlinkSync(REGISTRY_PATH); } catch(e) {}
const registry = new PersonaRegistry(REGISTRY_PATH);

// Test extractPersonaVector
console.log('--- Testing extractPersonaVector ---');
const result = personaBase.extractPersonaVector(
  path.join(PROJECT_ROOT, 'examples/basic-persona.yaml')
);
assert(result.personaId === 'a1b2c3d4-e5f6-7890-abcd-1234567890ab', 'extractPersonaVector returns correct personaId');
assert(result.vector.length === 768, 'Vector has 768 dimensions');

// Test PersonaRegistry
console.log('\n--- Testing PersonaRegistry ---');
const testPersona = {
  id: 'test-persona-1',
  metadata: { name: 'Test', alias: 'test', content_rating: 'SFW', license: 'MIT' },
  traits: { big_five: { openness: 0.5, conscientiousness: 0.5, extraversion: 0.5, agreeableness: 0.5, neuroticism: 0.5 } }
};

const entry = registry.createEntry(testPersona, { creator: 'tester', tags: ['test'], categories: ['demo'] });
assert(entry.id === 'test-persona-1', 'createEntry returns correct entry');

registry.updateCategories(entry);
assert(registry.registry.categories['demo'] !== undefined, 'updateCategories creates category');

registry.updateCreator(entry);
assert(registry.registry.creators['tester'] !== undefined, 'updateCreator creates creator');

const notExisting = registry.findExisting('non-existent-id');
assert(notExisting === null, 'findExisting returns null for non-existent');

const entry2 = registry.register(testPersona, { creator: 'tester2', tags: ['test2'], categories: ['demo2'] });
assert(registry.registry.personas.length >= 1, 'register adds to personas array');

const existing = registry.findExisting('test-persona-1');
assert(existing !== null, 'findExisting finds existing persona');

// Test PersonaMemory
console.log('\n--- Testing PersonaMemory ---');
const memory = new PersonaMemory('test-persona-mem');

const mem = memory.addMemory('episodic', 'Test memory content', { source: 'user', importance: 0.8 });
assert(mem.type === 'episodic', 'addMemory sets type');

const found = memory.searchMemories({ type: 'episodic' });
assert(found.length >= 1, 'searchMemories finds by type');

// Clean up
try { fs.unlinkSync(REGISTRY_PATH); } catch(e) {}

console.log(`\n=== Quality Improvement Test Summary ===`);
console.log(`Tests passed: ${passed}/${passed + failed}`);
if (failed > 0) {
  console.error('Some tests failed - CRAP scores will remain high');
  process.exit(1);
} else {
  console.log('All tests passed - coverage should improve significantly!');
}

// ========== Additional Tests for Coverage ==========
console.log('\n--- Testing importPersona (persona_loader) ---');

// Test: importPersona valid
try {
  const { loadPersona } = require(path.join(PROJECT_ROOT, 'engine/utils/persona_loader'));
  const persona = loadPersona(path.join(PROJECT_ROOT, 'examples/basic-persona.yaml'));
  assert(persona.id === 'a1b2c3d4-e5f6-7890-abcd-1234567890ab', 'importPersona loads valid persona');
  assert(persona.metadata.name === 'Ava', 'importPersona returns correct name');
} catch (err) {
  assert(false, `importPersona failed: ${err.message}`);
}

// Test: importPersona invalid file
try {
  const { loadPersona } = require(path.join(PROJECT_ROOT, 'engine/utils/persona_loader'));
  loadPersona('non-existent-file.yaml');
  assert(false, 'Should have thrown for invalid file');
} catch (err) {
  assert(true, 'importPersona throws for invalid file');
}

// Test: searchMemories (persona_memory.js)
const memory2 = new PersonaMemory('test-persona-cov');
memory2.addMemory('episodic', 'Test 1', { source: 'user', importance: 0.9 });
memory2.addMemory('semantic', 'Test 2', { source: 'persona', importance: 0.5 });

const allMem = memory2.searchMemories();
assert(allMem.length >= 2, 'searchMemories returns all memories');

const byType = memory2.searchMemories({ type: 'episodic' });
assert(byType.length >= 1, 'searchMemories filters by type');

const bySource = memory2.searchMemories({ source: 'user' });
assert(bySource.length >= 1, 'searchMemories filters by source');

const byImportance = memory2.searchMemories({ minImportance: 0.8 });
assert(byImportance.length >= 1, 'searchMemories filters by importance');

// Test: export (persona_memory.js)
try {
  const exported = memory2.export();
  assert(exported.includes('test-persona-cov'), 'export includes persona_id');
} catch (err) {
  assert(false, `export failed: ${err.message}`);
}

// Test: ModelBenchmark (model_benchmark.js)
console.log('\n--- Testing ModelBenchmark ---');
const { ModelBenchmark } = require(path.join(PROJECT_ROOT, 'engine/core/portability/index'));
const benchmark = new ModelBenchmark(path.join(PROJECT_ROOT, 'examples/basic-persona.yaml'));
benchmark.init().then(() => {
  return benchmark.runBenchmark(['gpt-4'], ['Tell me about yourself']);
}).then(() => {
  assert(benchmark.results.length >= 1, 'runBenchmark produces results');
  assert(benchmark.results[0].model === 'gpt-4', 'runBenchmark includes model name');
  
  // Test: generateReport
  const report = benchmark.generateReport();
  assert(report.includes('Model Consistency Benchmark'), 'generateReport includes title');
  assert(report.includes('gpt-4'), 'generateReport includes model');
  
  console.log(`\n=== Updated Quality Improvement Test Summary ===`);
  console.log(`Tests passed: ${passed}/${passed + failed}`);
  if (failed > 0) {
    console.error('Some tests failed');
    process.exit(1);
  } else {
    console.log('All tests passed - coverage should improve significantly!');
  }
}).catch(err => {
  console.error(`Test error: ${err.message}`);
  process.exit(1);
});
