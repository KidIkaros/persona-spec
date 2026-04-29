const { cosineSimilarity } = require('./persona_algebra');

const DEFAULT_DRIFT_THRESHOLD = 0.8;

function detectDrift(originalVector, currentVector, threshold = DEFAULT_DRIFT_THRESHOLD) {
  const similarity = cosineSimilarity(originalVector, currentVector);
  return {
    driftDetected: similarity < threshold,
    similarity,
    threshold
  };
}

function correctDrift(response, originalPersona, currentVector) {
  return {
    correctedResponse: `[Aligned to ${originalPersona.metadata.name}'s persona] ${response}`,
    originalPersonaId: originalPersona.id
  };
}

module.exports = { detectDrift, correctDrift, DEFAULT_DRIFT_THRESHOLD };
