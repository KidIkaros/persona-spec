const PersonaRegistry = require('/media/mo/BUENO/CascadeProjects/persona/ecosystem/persona_registry.js');
console.log('Loaded PersonaRegistry');
const r = new PersonaRegistry();
console.log('Created registry');
const testPersona = {
  id: 'test-1',
  metadata: { name: 'Test' },
  traits: { big_five: { openness: 0.5 } }
};
const entry = r.createEntry(testPersona, { creator: 'tester' });
console.log('createEntry result:', entry.id);
