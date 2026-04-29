function scalarMultiply(vector, scalar) {
  const result = new Float64Array(vector.length);
  for (let i = 0; i < vector.length; i++) result[i] = vector[i] * scalar;
  return result;
}

function addVectors(vecA, vecB) {
  if (vecA.length !== vecB.length) throw new Error('Vectors must have same length');
  const result = new Float64Array(vecA.length);
  for (let i = 0; i < vecA.length; i++) result[i] = vecA[i] + vecB[i];
  return result;
}

function subtractVectors(vecA, vecB) {
  if (vecA.length !== vecB.length) throw new Error('Vectors must have same length');
  const result = new Float64Array(vecA.length);
  for (let i = 0; i < vecA.length; i++) result[i] = vecA[i] - vecB[i];
  return result;
}

function weightedMix(vecA, weightA, vecB, weightB) {
  return addVectors(scalarMultiply(vecA, weightA), scalarMultiply(vecB, weightB));
}

function cosineSimilarity(vecA, vecB) {
  if (vecA.length !== vecB.length) throw new Error('Vectors must have same length');
  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dot += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  normA = Math.sqrt(normA);
  normB = Math.sqrt(normB);
  return normA === 0 || normB === 0 ? 0 : dot / (normA * normB);
}

module.exports = { scalarMultiply, addVectors, subtractVectors, weightedMix, cosineSimilarity };
