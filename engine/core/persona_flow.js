const { scalarMultiply, addVectors } = require('./persona_algebra');

function generateContextVector(dimensions = 768, contextType = 'neutral') {
  const vector = new Float64Array(dimensions);
  switch(contextType) {
    case 'technical': vector[0] = 0.3; break;
    case 'casual': vector[1] = 0.2; break;
    default: break;
  }
  return vector;
}

function adjustPersonaVector(personaVector, contextVector, contextWeight = 0.1) {
  if (personaVector.length !== contextVector.length) {
    throw new Error('Persona and context vectors must have same length');
  }
  return addVectors(personaVector, scalarMultiply(contextVector, contextWeight));
}

function getContextFromHistory(history = []) {
  if (history.length === 0) return 'neutral';
  const lastMsg = history[history.length - 1].toLowerCase();
  if (lastMsg.includes('code') || lastMsg.includes('python')) return 'technical';
  if (lastMsg.includes('hi') || lastMsg.includes('hello')) return 'casual';
  return 'neutral';
}

module.exports = { generateContextVector, adjustPersonaVector, getContextFromHistory };
