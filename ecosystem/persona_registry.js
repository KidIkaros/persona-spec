const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

/**
 * Open Persona Registry
 * Searchable, cross-platform persona registry
 */
class PersonaRegistry {
  constructor(registryPath = null) {
    this.registryPath = registryPath || path.join(__dirname, '../../ecosystem/registry.json');
    this.registry = this.loadRegistry();
  }

  // Load registry from disk
  loadRegistry() {
    try {
      if (fs.existsSync(this.registryPath)) {
        return JSON.parse(fs.readFileSync(this.registryPath, 'utf8'));
      }
    } catch (e) {
      console.error('Failed to load registry:', e.message);
    }
    return {
      version: '1.0.0',
      personas: [],
      categories: {},
      creators: {},
      stats: { total_personas: 0, total_downloads: 0 }
    };
  }

  // Save registry to disk
  saveRegistry() {
    this.registry.stats.total_personas = this.registry.personas.length;
    fs.writeFileSync(this.registryPath, JSON.stringify(this.registry, null, 2));
  }

  // Create a registry entry from persona + metadata
  createEntry(persona, metadata = {}) {
    return {
      id: persona.id,
      name: persona.metadata?.name || 'Unnamed',
      alias: persona.metadata?.alias || persona.id,
      version: persona.version || '1.0.0',
      content_rating: persona.metadata?.content_rating || 'SFW',
      license: persona.metadata?.license || 'MIT',
      creator: metadata.creator || 'anonymous',
      description: metadata.description || '',
      tags: metadata.tags || [],
      categories: metadata.categories || [],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      download_count: 0,
      rating: 0,
      reviews: []
    };
  }

  // Update registry categories based on entry
  updateCategories(entry) {
    entry.categories.forEach(cat => {
      if (!this.registry.categories[cat]) {
        this.registry.categories[cat] = { name: cat, count: 0 };
      }
      this.registry.categories[cat].count++;
    });
  }

  // Update creator stats
  updateCreator(entry) {
    if (!this.registry.creators[entry.creator]) {
      this.registry.creators[entry.creator] = { name: entry.creator, persona_count: 0 };
    }
    this.registry.creators[entry.creator].persona_count++;
  }

  // Check for existing persona by ID (returns null instead of undefined)
  findExisting(id) {
    const found = this.registry.personas.find(p => p.id === id);
    return found || null;
  }

  // Register a persona
  register(persona, metadata = {}) {
    const entry = this.createEntry(persona, metadata);

    // Check for duplicates
    const existing = this.findExisting(entry.id);
    if (existing) {
      Object.assign(existing, entry);
      existing.updated_at = new Date().toISOString();
    } else {
      this.registry.personas.push(entry);
    }

    // Update categories and creator
    this.updateCategories(entry);
    this.updateCreator(entry);

    this.saveRegistry();
    return entry;
  }

  // Apply search filters to results
  applyFilters(results, query) {
    let filtered = [...results];

    // Filter by name/description
    if (query.q) {
      const searchTerm = query.q.toLowerCase();
      filtered = filtered.filter(p =>
        p.name.toLowerCase().includes(searchTerm) ||
        p.description.toLowerCase().includes(searchTerm)
      );
    }

    // Filter by category
    if (query.category) {
      filtered = filtered.filter(p => p.categories.includes(query.category));
    }

    // Filter by content rating
    if (query.rating) {
      filtered = filtered.filter(p => p.content_rating === query.rating);
    }

    // Filter by creator
    if (query.creator) {
      filtered = filtered.filter(p => p.creator === query.creator);
    }

    return filtered;
  }

  // Apply sorting to results
  applySorting(results, query) {
    const sortBy = query.sort || 'name';
    const sortOrder = query.order === 'desc' ? -1 : 1;
    const sorted = [...results];
    sorted.sort((a, b) => {
      if (a[sortBy] < b[sortBy]) return -1 * sortOrder;
      if (a[sortBy] > b[sortBy]) return 1 * sortOrder;
      return 0;
    });
    return sorted;
  }

  // Apply pagination to results
  applyPagination(results, query) {
    const page = parseInt(query.page) || 1;
    const limit = parseInt(query.limit) || 20;
    const start = (page - 1) * limit;
    return {
      total: results.length,
      page,
      limit,
      results: results.slice(start, start + limit)
    };
  }

  // Search personas
  search(query = {}) {
    let results = [...this.registry.personas];

    // Apply filters, sorting, and pagination
    results = this.applyFilters(results, query);
    results = this.applySorting(results, query);
    return this.applyPagination(results, query);
  }

  // Get persona by ID
  getById(id) {
    return this.registry.personas.find(p => p.id === id) || null;
  }

  // Increment download count
  download(id) {
    const persona = this.getById(id);
    if (!persona) return null;
    persona.download_count++;
    this.registry.stats.total_downloads++;
    this.saveRegistry();
    return persona;
  }

  // Add review
  addReview(id, userId, rating, comment) {
    const persona = this.getById(id);
    if (!persona) return null;

    const review = {
      id: crypto.randomUUID(),
      user_id: userId,
      rating: Math.max(1, Math.min(5, rating)),
      comment,
      created_at: new Date().toISOString()
    };

    persona.reviews.push(review);
    
    // Recalculate average rating
    const totalRating = persona.reviews.reduce((sum, r) => sum + r.rating, 0);
    persona.rating = totalRating / persona.reviews.length;

    this.saveRegistry();
    return review;
  }

  // Get statistics
  getStats() {
    return {
      ...this.registry.stats,
      categories: Object.keys(this.registry.categories).length,
      creators: Object.keys(this.registry.creators).length
    };
  }

  // Export for federation
  exportForFederation() {
    return {
      version: this.registry.version,
      exported_at: new Date().toISOString(),
      personas: this.registry.personas.map(p => ({
        id: p.id,
        name: p.name,
        alias: p.alias,
        content_rating: p.content_rating,
        license: p.license,
        creator: p.creator,
        tags: p.tags,
        categories: p.categories,
        rating: p.rating,
        download_count: p.download_count
      }))
    };
  }
}

module.exports = PersonaRegistry;
