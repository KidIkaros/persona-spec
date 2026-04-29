// Quick fix: Test export with valid UUID
const { PersonaMemory } = require('/media/mo/BUENO/CascadeProjects/persona/engine/core/memory/index');
const crypto = require('crypto');

// Generate valid UUID
const validUuid = crypto.randomUUID();
console.log('Testing with UUID:', validUuid);

const memory = new PersonaMemory(validUuid);
const mem = memory.addMemory('episodic', 'Test content', { source: 'user' });

try {
  const exported = memory.export();
  console.log('✅ Export succeeded with valid UUID');
  console.log('persona_id in export:', exported.includes(validUuid));
} catch (err) {
  console.error('❌ Export failed:', err.message);
}
