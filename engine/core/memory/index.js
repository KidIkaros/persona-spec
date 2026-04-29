const fs = require('fs');
const path = require('path');
const PersonaMemory = require('./persona_memory');
const MemoryAttribution = require('./attribution');

/**
 * Multimodal Memory Manager (PersonaVLM-style)
 * Handles text, image, audio, and video memories with cross-modal consistency
 */
class MultimodalMemory {
  constructor(personaId, options = {}) {
    this.personaId = personaId;
    this.textMemory = new PersonaMemory(personaId, options);
    this.imageMemory = new PersonaMemory(personaId, { ...options, defaultType: 'multimodal' });
    this.audioMemory = new PersonaMemory(personaId, { ...options, defaultType: 'multimodal' });
    this.attribution = new MemoryAttribution();
  }

  // Add text memory
  addText(content, options = {}) {
    const memory = this.textMemory.addMemory('episodic', content, {
      ...options,
      source: options.source || 'user'
    });
    if (options.interactionId) {
      this.attribution.record(memory.id, options.interactionId, content, 1.0);
    }
    return memory;
  }

  // Add image memory (with metadata)
  addImage(imageUrl, caption, options = {}) {
    const memory = this.imageMemory.addMemory('multimodal', caption || '', {
      ...options,
      media_url: imageUrl,
      source: options.source || 'user',
      tags: ['image', ...(options.tags || [])]
    });
    if (options.interactionId) {
      this.attribution.record(memory.id, options.interactionId, caption || imageUrl, 0.9);
    }
    return memory;
  }

  // Add audio memory
  addAudio(audioUrl, transcript, options = {}) {
    const memory = this.audioMemory.addMemory('multimodal', transcript || '', {
      ...options,
      media_url: audioUrl,
      source: options.source || 'user',
      tags: ['audio', ...(options.tags || [])]
    });
    if (options.interactionId) {
      this.attribution.record(memory.id, options.interactionId, transcript || audioUrl, 0.8);
    }
    return memory;
  }

  // Cross-modal search (search across all memory types)
  searchAll(query = {}) {
    const textResults = this.textMemory.searchMemories(query);
    const imageResults = this.imageMemory.searchMemories({ ...query, type: 'multimodal' });
    const audioResults = this.audioMemory.searchMemories({ ...query, type: 'multimodal' });
    
    return {
      text: textResults,
      images: imageResults,
      audio: audioResults,
      total: textResults.length + imageResults.length + audioResults.length
    };
  }

  // Get consolidated memory for LLM context (PersonaVLM-style)
  getContextForLLM(maxMemories = 10) {
    const recentText = this.textMemory.searchMemories()
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, maxMemories)
      .map(m => `[${m.type}] ${m.content}`)
      .join('\n');
    
    const imageUrls = this.imageMemory.searchMemories({ type: 'multimodal' })
      .slice(0, 5)
      .map(m => m.media_url)
      .filter(Boolean);
    
    return {
      textContext: recentText,
      imageUrls,
      memoryCount: this.textMemory.memories.length + this.imageMemory.memories.length + this.audioMemory.memories.length
    };
  }

  // Export all memories
  exportAll(format = 'json') {
    return JSON.stringify({
      persona_id: this.personaId,
      text_memories: JSON.parse(this.textMemory.export()),
      image_memories: JSON.parse(this.imageMemory.export()),
      audio_memories: JSON.parse(this.audioMemory.export()),
      attributions: JSON.parse(this.attribution.export())
    }, null, 2);
  }

  // Load from exported data
  static load(data) {
    const parsed = typeof data === 'string' ? JSON.parse(data) : data;
    const mm = new MultimodalMemory(parsed.persona_id);
    
    mm.textMemory = PersonaMemory.load(parsed.text_memories);
    mm.imageMemory = PersonaMemory.load(parsed.image_memories);
    mm.audioMemory = PersonaMemory.load(parsed.audio_memories);
    mm.attribution = MemoryAttribution.load(parsed.attributions);
    
    return mm;
  }
}

module.exports = { PersonaMemory, MemoryAttribution, MultimodalMemory };
