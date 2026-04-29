const path = require('path');
const { extractPersonaVector } = require('../core/persona_base');
const { scalarMultiply, weightedMix, cosineSimilarity } = require('../core/persona_algebra');
const { adjustPersonaVector, getContextFromHistory } = require('../core/persona_flow');
const { detectDrift } = require('../core/drift_detector');

const TEST_PERSONA = path.join(__dirname, '../../examples/basic-persona.yaml');
let passed = 0, failed = 0;

function assert(condition, testName) {
  if (condition) { console.log(`✅ ${testName}`); passed++; }
  else { console.error(`❌ ${testName}`); failed++; }
}

// Test 1: Extract persona vector
try {
  const personaData = extractPersonaVector(TEST_PERSONA);
  assert(personaData.vector.length === 768, 'Persona vector has 768 dimensions');
  assert(personaData.bigFive.openness === 0.8, 'Openness trait is 0.8');
  assert(personaData.bigFive.extraversion === 0.6, 'Extraversion trait is 0.6');
} catch (err) { assert(false, `Extract persona vector: ${err.message}`); }

// Test 2: Scalar multiplication
const testVec = new Float64Array([1, 2, 3]);
const scaled = scalarMultiply(testVec, 2);
assert(scaled[0] === 2 && scaled[1] === 4 && scaled[2] === 6, 'Scalar multiplication works');

// Test 3: Weighted mixing
const vecA = new Float64Array([1, 0, 0]);
const vecB = new Float64Array([0, 1, 0]);
const mixed = weightedMix(vecA, 0.7, vecB, 0.3);
assert(mixed[0] === 0.7 && mixed[1] === 0.3, 'Weighted mixing works');

// Test 4: Cosine similarity
const vecC = new Float64Array([1, 0, 0]);
const vecD = new Float64Array([1, 0, 0]);
assert(cosineSimilarity(vecC, vecD) === 1, 'Identical vectors have 1.0 similarity');

// Test 5: Context adjustment (floating point safe)
const originalVec = new Float64Array([0.8, 0.6, 0.0]);
const contextVec = new Float64Array([0.1, 0.0, 0.0]);
const adjusted = adjustPersonaVector(originalVec, contextVec, 0.5);
assert(Math.abs(adjusted[0] - 0.85) < 0.001, 'Context adjustment works');

// Test 6: Drift detection
const original = new Float64Array([1, 0, 0]);
const drifted = new Float64Array([0, 1, 0]);
assert(detectDrift(original, drifted).driftDetected === true, 'Drift detected for orthogonal vectors');

// Test 7: Context from history
assert(getContextFromHistory(['Hello there!']) === 'casual', 'Casual context detected');
assert(getContextFromHistory(['Write Python code']) === 'technical', 'Technical context detected');

console.log(`\nTests passed: ${passed}/${passed + failed}`);
if (failed > 0) process.exit(1);
