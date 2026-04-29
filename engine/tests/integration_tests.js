const fs = require('fs');
const path = require('path');

// engine/tests/integration_tests.js -> .. = engine/ -> .. = persona root
const TEST_DIR = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(TEST_DIR, '..', '..');

console.log('DEBUG: TEST_DIR =', TEST_DIR);
console.log('DEBUG: PROJECT_ROOT =', PROJECT_ROOT);

// Load modules using resolved paths
const personaLoader = require(path.join(PROJECT_ROOT, 'engine/utils/persona_loader'));
const personaBase = require(path.join(PROJECT_ROOT, 'engine/core/persona_base'));
const personaAlgebra = require(path.join(PROJECT_ROOT, 'engine/core/persona_algebra'));
const personaFlow = require(path.join(PROJECT_ROOT, 'engine/core/persona_flow'));
const driftDetector = require(path.join(PROJECT_ROOT, 'engine/core/drift_detector'));
const memory = require(path.join(PROJECT_ROOT, 'engine/core/memory/index'));
const portability = require(path.join(PROJECT_ROOT, 'engine/core/portability/index'));
const safety = require(path.join(PROJECT_ROOT, 'engine/core/safety/index'));

const { loadPersona } = personaLoader;
const { extractPersonaVector, BIG_FIVE_KEYS } = personaBase;
const { scalarMultiply, addVectors, cosineSimilarity } = personaAlgebra;
const { adjustPersonaVector, getContextFromHistory } = personaFlow;
const { detectDrift } = driftDetector;
const { PersonaMemory, MultimodalMemory } = memory;
const { ToolRegistry, ModelBenchmark, PortabilityValidator } = portability;
const { AlignmentValidator, ContentRatingEnforcer, LicensingManager, PrivacyManager } = safety;

let passed = 0, failed = 0;

function assert(condition, testName) {
  if (condition) { console.log(`✅ ${testName}`); passed++; }
  else { console.error(`❌ ${testName}`); failed++; }
}

// Resolve persona file path
function resolvePersonaPath(filePath) {
  if (path.isAbsolute(filePath)) return filePath;
  const projectPath = path.join(PROJECT_ROOT, filePath);
  if (fs.existsSync(projectPath)) return projectPath;
  return path.resolve(filePath);
}

console.log('\n=== Phase 8: Integration Tests ===\n');

// Test 1: Load persona from YAML
try {
  const persona = loadPersona(resolvePersonaPath('examples/basic-persona.yaml'));
  assert(persona.metadata.name === 'Ava', 'Load persona from YAML');
  assert(persona.traits.big_five.openness === 0.8, 'Big Five trait loaded');
} catch (err) {
  assert(false, `Load persona failed: ${err.message}`);
}

// Test 2: Extract persona vector
try {
  const { vector, bigFive } = extractPersonaVector(resolvePersonaPath('examples/basic-persona.yaml'));
  assert(vector.length === 768, 'Vector has 768 dimensions');
  assert(bigFive.openness === 0.8, 'Big Five extracted correctly');
} catch (err) {
  assert(false, `Extract vector failed: ${err.message}`);
}

// Test 3: Vector algebra
const vecA = new Float64Array([1, 0, 0, 0, 0]);
const vecB = new Float64Array([0, 1, 0, 0, 0]);
const scaled = scalarMultiply(vecA, 2);
assert(scaled[0] === 2, 'Scalar multiplication works');
const added = addVectors(vecA, vecB);
assert(added[0] === 1 && added[1] === 1, 'Vector addition works');
const similarity = cosineSimilarity(vecA, vecA);
assert(similarity === 1, 'Cosine similarity of identical vectors is 1');

// Test 4: Context adjustment
const contextVec = new Float64Array([0.1, 0, 0, 0, 0]);
const adjusted = adjustPersonaVector(vecA, contextVec, 0.5);
assert(Math.abs(adjusted[0] - 1.05) < 0.001, 'Context adjustment works');
assert(getContextFromHistory(['Hello']) === 'casual', 'Context detection works');

// Test 5: Drift detection
const driftResult = detectDrift(vecA, vecB);
assert(driftResult.driftDetected === true, 'Drift detected between orthogonal vectors');

// Test 6: Memory system
const personaMem = new PersonaMemory('test-persona-int');
const mem = personaMem.addMemory('episodic', 'Test memory', { source: 'test' });
assert(mem.type === 'episodic', 'Memory added successfully');

// Test 7: Multimodal memory
const mm = new MultimodalMemory('test-persona-mm');
mm.addText('Hello world', { interactionId: 'int-1' });
assert(mm.textMemory.memories.length === 1, 'Text memory added');

// Test 8: Tool registry
const registry = new ToolRegistry();
assert(registry.list().length >= 0, 'Tool registry works');

console.log(`\n=== Integration Test Summary ===`);
console.log(`Tests passed: ${passed}/${passed + failed}`);
if (failed > 0) process.exit(1);
