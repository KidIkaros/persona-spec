const PersonaMemory = require('./persona_memory');

/**
 * Memory Attribution Tracker
 * Tracks which interactions/prompts created or modified memories
 */
class MemoryAttribution {
  constructor() {
    this.attributions = []; // { memory_id, interaction_id, prompt, timestamp, confidence }
  }

  // Record attribution for a memory
  record(memoryId, interactionId, prompt, confidence = 1.0) {
    this.attributions.push({
      memory_id: memoryId,
      interaction_id: interactionId,
      prompt: prompt.substring(0, 500), // Truncate long prompts
      timestamp: new Date().toISOString(),
      confidence
    });
  }

  // Get all attributions for a memory
  getAttributions(memoryId) {
    return this.attributions.filter(a => a.memory_id === memoryId);
  }

  // Get all memories created by an interaction
  getMemoriesByInteraction(interactionId) {
    return this.attributions
      .filter(a => a.interaction_id === interactionId)
      .map(a => a.memory_id);
  }

  // Export attributions
  export() {
    return JSON.stringify({ attributions: this.attributions }, null, 2);
  }

  // Load attributions
  static load(data) {
    const parsed = typeof data === 'string' ? JSON.parse(data) : data;
    const ma = new MemoryAttribution();
    ma.attributions = parsed.attributions || [];
    return ma;
  }
}

module.exports = MemoryAttribution;
