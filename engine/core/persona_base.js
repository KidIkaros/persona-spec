const { loadPersona } = require('../utils/persona_loader');

const DEFAULT_DIMENSIONS = 768;
const BIG_FIVE_KEYS = ['openness', 'conscientiousness', 'extraversion', 'agreeableness', 'neuroticism'];

// Validate and extract a single Big Five trait score
function extractTraitScore(bigFive, trait, vector, idx) {
  if (idx >= vector.length) return;
  const score = bigFive[trait];
  if (typeof score !== 'number' || score < 0 || score > 1) {
    throw new Error(`Invalid Big Five trait ${trait}: must be 0-1 number`);
  }
  vector[idx] = score;
}

// Process custom numeric traits into vector
function processCustomTraits(customTraits, vector, startIndex) {
  let customIdx = startIndex;
  for (const [key, value] of Object.entries(customTraits)) {
    if (customIdx >= vector.length) break;
    if (typeof value === 'number' && value >= 0 && value <= 1) {
      vector[customIdx] = value;
      customIdx++;
    }
  }
}

function extractPersonaVector(personaPath, dimensions = DEFAULT_DIMENSIONS) {
  const persona = loadPersona(personaPath);
  const bigFive = persona.traits.big_five;
  const vector = new Float64Array(dimensions);
  
  // Extract Big Five traits
  BIG_FIVE_KEYS.forEach((trait, idx) => {
    extractTraitScore(bigFive, trait, vector, idx);
  });
  
  // Process custom traits
  const customTraits = persona.traits.custom || {};
  processCustomTraits(customTraits, vector, BIG_FIVE_KEYS.length);
  
  return {
    personaId: persona.id,
    vector,
    dimensions,
    bigFive: { ...bigFive }
  };
}

module.exports = { extractPersonaVector, BIG_FIVE_KEYS, DEFAULT_DIMENSIONS };
