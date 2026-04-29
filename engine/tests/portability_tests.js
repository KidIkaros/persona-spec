const { ToolRegistry, ModelBenchmark, PortabilityValidator, ZKIdentity } = require('../core/portability/index');
const path = require('path');

const TEST_PERSONA = path.join(__dirname, '../../examples/basic-persona.yaml');
let passed = 0, failed = 0;
let validator; // Define in outer scope

function assert(condition, testName) {
  if (condition) { console.log(`✅ ${testName}`); passed++; }
  else { console.error(`❌ ${testName}`); failed++; }
}

// === Tool Registry Tests ===
console.log('\n=== Tool Registry Tests ===');

const registry = new ToolRegistry();

// Test1: Register a tool
const tool1 = {
  id: 'web/search',
  name: 'Web Search',
  version: '1.0.0',
  description: 'Search the web',
  schema: {
    type: 'object',
    properties: {
      query: { type: 'string' }
    },
    required: ['query']
  },
  platforms: ['openai', 'generic'],
  categories: ['search', 'web']
};
const toolId = registry.register(tool1);
assert(toolId === 'web/search', 'Tool registered successfully');

// Test2: Get tool
const retrieved = registry.get('web/search');
assert(retrieved && retrieved.name === 'Web Search', 'Get tool by ID works');

// Test3: Get by platform
const openaiTools = registry.getByPlatform('openai');
assert(openaiTools.length === 1 && openaiTools[0].id === 'web/search', 'Get tools by platform works');

// Test4: Get by category
const searchTools = registry.getByCategory('search');
assert(searchTools.length === 1, 'Get tools by category works');

// Test5: Validate tool call
const validCall = registry.validateCall('web/search', { query: 'test' });
assert(validCall.valid === true, 'Valid tool call passes validation');

const invalidCall = registry.validateCall('web/search', {});
assert(invalidCall.valid === false, 'Invalid tool call fails validation');

// Test6: Export and load
const exported = registry.export();
assert(exported.includes('web/search'), 'Export contains tool ID');
const loaded = ToolRegistry.load(exported);
assert(loaded.get('web/search') !== null, 'Load from export works');

// === Model Benchmark Tests ===
console.log('\n=== Model Benchmark Tests ===');

// Test7: Initialize benchmark
const benchmark = new ModelBenchmark(TEST_PERSONA);
assert(benchmark.personaPath === TEST_PERSONA, 'Benchmark initialized with persona path');

// Test8: Run benchmark (mock)
benchmark.init().then(() => {
  return benchmark.runBenchmark(['gpt-4', 'claude-3'], ['Tell me about yourself']);
}).then(() => {
  assert(benchmark.results.length === 2, 'Benchmark ran for 2 models');
  
  // Test9: Check benchmark results
  const gptResult = benchmark.results.find(r => r.model === 'gpt-4');
  assert(gptResult && gptResult.stability, 'GPT-4 benchmark has stability rating');
  
  // Test10: Generate report
  const report = benchmark.generateReport();
  assert(report.includes('Model Consistency Benchmark'), 'Report generated with title');
  
  // === Portability Validator Tests ===
  console.log('\n=== Portability Validator Tests ===');
  
  validator = new PortabilityValidator(); // Assign to outer scope variable
  assert(validator.validationResults.length === 0, 'Validator starts with no results');
  
  // Test11: Validate portability
  return validator.validatePortability(TEST_PERSONA, ['generic', 'openai']);
}).then(() => {
  assert(validator.validationResults.length === 1, 'Validation result recorded');
  assert(validator.validationResults[0].platforms['generic'], 'Generic platform validated');
  
  // Test12: Generate validation report
  const report = validator.generateReport();
  assert(report.includes('Portability Validation'), 'Validation report generated');
  
  // === ZK Identity Tests ===
  console.log('\n=== ZK Identity Tests ===');
  
  const zk = new ZKIdentity();
  
  // Test13: Generate key pair
  const keys = zk.generateKeyPair();
  assert(keys.publicKey && keys.privateKey, 'Key pair generated');
  
  // Test14: Sign and verify
  const message = 'Test message for signing';
  const signature = zk.sign(message);
  assert(signature && typeof signature === 'string', 'Message signed successfully');
  
  const verified = zk.verify(message, signature);
  assert(verified === true, 'Signature verified successfully');
  
  // Test15: Generate ZK proof
  const challenge = 'test-challenge-123';
  const proof = zk.generateZKProof(challenge);
  assert(proof && proof.type === 'mock-zk-snark', 'ZK proof generated');
  
  // Test16: Verify ZK proof
  const proofVerified = zk.verifyZKProof(proof, challenge, proof.public_key_hash);
  assert(proofVerified === true, 'ZK proof verified');
  
  // Test17: Export identity
  const identity = zk.exportIdentity();
  assert(identity.ed25519_public_key && identity.ed25519_public_key.length === 64, 'Identity exported with public key');
  
  console.log(`\n=== Phase4 Tests Summary ===`);
  console.log(`Tests passed: ${passed}/${passed + failed}`);
  if (failed > 0) process.exit(1);
}).catch(err => {
  console.error(`Test error: ${err.message}`);
  process.exit(1);
});
