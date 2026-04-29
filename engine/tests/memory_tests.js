const { PersonaMemory, MemoryAttribution, MultimodalMemory } = require('../core/memory/index');
const crypto = require('crypto');

let passed = 0, failed = 0;

function assert(condition, testName) {
  if (condition) { console.log(`✅ ${testName}`); passed++; }
  else { console.error(`❌ ${testName}`); failed++; }
}

// Test1: Create PersonaMemory instance
const pm = new PersonaMemory('test-persona-id');
assert(pm.personaId === 'test-persona-id', 'PersonaMemory created with correct persona ID');
assert(pm.memories.length === 0, 'Initial memories array is empty');

// Test2: Add episodic memory
const mem1 = pm.addMemory('episodic', 'User said hello', { source: 'user', importance: 0.8 });
assert(mem1.type === 'episodic', 'Episodic memory added successfully');
assert(mem1.importance === 0.8, 'Memory importance set correctly');
assert(pm.memories.length === 1, 'Memory count increased to 1');

// Test3: Add semantic memory
const mem2 = pm.addMemory('semantic', 'User prefers Python over JS', { tags: ['preference', 'programming'] });
assert(mem2.tags.includes('programming'), 'Semantic memory tags work');

// Test4: Search memories
const results = pm.searchMemories({ type: 'episodic' });
assert(results.length === 1, 'Search by type returns correct results');

const taggedResults = pm.searchMemories({ tags: ['programming'] });
assert(taggedResults.length === 1, 'Search by tags works');

// Test5: Encryption
const encryptionKey = crypto.randomBytes(32).toString('hex');
const pmEncrypted = new PersonaMemory('encrypted-persona', {
  encryption: { enabled: true, algorithm: 'aes-256-gcm', key: encryptionKey }
});
pmEncrypted.addMemory('episodic', 'Secret memory', { importance: 1.0 });
assert(pmEncrypted.memories[0].encrypted === true, 'Memory marked as encrypted');
assert(pmEncrypted.memories[0].content !== 'Secret memory', 'Content is encrypted');

// Test6: Redact memory
pm.redact(mem1.id);
assert(pm.memories.length === 1, 'Memory redacted successfully');

// Test7: Purge memories
pm.purge();
assert(pm.memories.length === 0, 'All memories purged');

// Test8: Memory attribution
const attr = new MemoryAttribution();
attr.record('mem-123', 'interaction-456', 'User mentioned liking AI');
assert(attr.attributions.length === 1, 'Attribution recorded');
assert(attr.getAttributions('mem-123').length === 1, 'Get attributions by memory ID works');

// Test9: Multimodal memory
const mm = new MultimodalMemory('a1b2c3d4-e5f6-7890-abcd-1234567890ab');
mm.addText('Hello world', { interactionId: 'int-1' });
mm.addImage('https://example.com/image.jpg', 'A nice view', { interactionId: 'int-2' });
assert(mm.textMemory.memories.length === 1, 'Text memory added');
assert(mm.imageMemory.memories.length === 1, 'Image memory added');

// Test10: Get LLM context
const context = mm.getContextForLLM(5);
assert(context.textContext.includes('Hello world'), 'LLM context includes text');
assert(context.imageUrls.length === 1, 'LLM context includes image URLs');

// Test11: Export and load
const exported = mm.exportAll();
assert(exported.includes('a1b2c3d4-e5f6-7890-abcd-1234567890ab'), 'Export contains persona ID');
const loaded = MultimodalMemory.load(exported);
assert(loaded.personaId === 'a1b2c3d4-e5f6-7890-abcd-1234567890ab', 'Load from export works');

console.log(`\nMemory System Tests passed: ${passed}/${passed + failed}`);
if (failed > 0) process.exit(1);
