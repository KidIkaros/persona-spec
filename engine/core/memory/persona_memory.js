const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

class PersonaMemory {
  constructor(personaId) {
    this.personaId = personaId;
    this.memories = [];
    this.encryption = { enabled: false };
    this.retentionPolicy = { max_memories: 1000, auto_purge_days: 365, min_importance: 0 };
    this.created_at = new Date().toISOString();
    this.updated_at = this.created_at;
  }

  // Load memory from disk (stub)
  load() { return this.memories; }

  // Save memory to disk (stub)
  save() { this.updated_at = new Date().toISOString(); }

  // Add a new memory
  addMemory(type, content, options = {}) {
    const memory = {
      id: crypto.randomUUID(),
      type,
      content,
      timestamp: new Date().toISOString(),
      source: options.source || 'user',
      importance: options.importance || 0.5,
      encrypted: this.encryption.enabled,
      tags: options.tags || []
    };
    
    if (options.media_url) memory.media_url = options.media_url;
    
    this.memories.push(memory);
    this.updated_at = new Date().toISOString();
    this.applyRetentionPolicy();
    return memory;
  }

  // Get memory by ID
  getMemory(memoryId) {
    const memory = this.memories.find(m => m.id === memoryId);
    if (!memory) return null;
    if (memory.encrypted && this.encryption.enabled) {
      return { ...memory, content: this.decrypt(memory.content) };
    }
    return memory;
  }

  // Filter by type
  filterByType(results, type) {
    return type ? results.filter(m => m.type === type) : results;
  }

  // Filter by tags
  filterByTags(results, tags) {
    return tags ? results.filter(m => tags.some(tag => m.tags.includes(tag))) : results;
  }

  // Filter by source
  filterBySource(results, source) {
    return source ? results.filter(m => m.source === source) : results;
  }

  // Filter by importance
  filterByImportance(results, minImportance) {
    return (minImportance !== undefined) ? results.filter(m => m.importance >= minImportance) : results;
  }

  // Decrypt results if needed
  maybeDecryptResults(results) {
    if (!this.encryption.enabled) return results;
    return results.map(m => ({
      ...m,
      content: m.encrypted ? this.decrypt(m.content) : m.content
    }));
  }

  // Search memories
  searchMemories(query = {}) {
    let results = this.memories;
    results = this.filterByType(results, query.type);
    results = this.filterByTags(results, query.tags);
    results = this.filterBySource(results, query.source);
    results = this.filterByImportance(results, query.minImportance);
    return this.maybeDecryptResults(results);
  }

  // Apply retention policy
  applyRetentionPolicy() {
    if (this.retentionPolicy.auto_purge_days > 0) {
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() - this.retentionPolicy.auto_purge_days);
      this.memories = this.memories.filter(m => 
        new Date(m.timestamp) >= cutoff || m.importance >= this.retentionPolicy.min_importance
      );
    }
    if (this.memories.length > this.retentionPolicy.max_memories) {
      this.memories.sort((a, b) => b.importance - a.importance);
      this.memories = this.memories.slice(0, this.retentionPolicy.max_memories);
    }
  }

  // Redact memories
  redact(memoryIds) {
    const ids = Array.isArray(memoryIds) ? memoryIds : [memoryIds];
    this.memories = this.memories.filter(m => !ids.includes(m.id));
    this.updated_at = new Date().toISOString();
  }

  // Purge memories
  purge(filter = {}) {
    if (filter.before) {
      const beforeDate = new Date(filter.before);
      this.memories = this.memories.filter(m => new Date(m.timestamp) >= beforeDate);
    } else {
      this.memories = [];
    }
    this.updated_at = new Date().toISOString();
  }

  // Export memories
  export(format = 'json') {
    const data = {
      persona_id: this.personaId,
      memories: this.memories,
      retention_policy: { ...this.retentionPolicy },
      exported_at: new Date().toISOString()
    };
    // Validate against schema (simplified check)
    if (data.persona_id && !data.persona_id.match(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/)) {
      throw new Error('Invalid persona_id format - must be UUID');
    }
    this.memories.forEach(m => {
      if (m.source && !['user', 'persona', 'system', 'external'].includes(m.source)) {
        throw new Error(`Invalid source: ${m.source}`);
      }
    });
    return format === 'yaml' ? require('js-yaml').dump(data) : JSON.stringify(data, null, 2);
  }

  // Decrypt function (stub)
  decrypt(content) {
    // In real implementation, decrypt the content
    return content; // placeholder
  }
}

module.exports = { PersonaMemory };
