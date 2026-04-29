const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

/**
 * Federation Protocol - No vendor lock-in
 * Enables personas to work across multiple platforms
 */
class FederationProtocol {
  constructor(configPath = null) {
    this.configPath = configPath || path.join(__dirname, '../ecosystem/federation.json');
    this.config = this.loadConfig();
  }

  // Load federation config
  loadConfig() {
    try {
      if (fs.existsSync(this.configPath)) {
        return JSON.parse(fs.readFileSync(this.configPath, 'utf8'));
      }
    } catch (e) {
      console.error('Failed to load federation config:', e.message);
    }
    return {
      version: '1.0.0',
      nodes: {},       // Registered federation nodes
      bridges: {},     // Cross-platform bridges
      stats: { total_nodes: 0, total_bridges: 0 }
    };
  }

  // Save config
  saveConfig() {
    this.config.stats.total_nodes = Object.keys(this.config.nodes).length;
    this.config.stats.total_bridges = Object.keys(this.config.bridges).length;
    fs.writeFileSync(this.configPath, JSON.stringify(this.config, null, 2));
  }

  // Register a federation node
  registerNode(nodeId, metadata = {}) {
    this.config.nodes[nodeId] = {
      id: nodeId,
      name: metadata.name || nodeId,
      url: metadata.url || null,
      api_endpoint: metadata.api_endpoint || '/api/v1/personas',
      supported_formats: metadata.supported_formats || ['json', 'yaml'],
      public_key: metadata.public_key || null,
      registered_at: new Date().toISOString(),
      last_seen: new Date().toISOString(),
      status: 'active' // active, inactive, blocked
    };
    this.saveConfig();
    return this.config.nodes[nodeId];
  }

  // Register a cross-platform bridge
  registerBridge(bridgeId, metadata = {}) {
    this.config.bridges[bridgeId] = {
      id: bridgeId,
      name: metadata.name || bridgeId,
      source_platform: metadata.source_platform,
      target_platform: metadata.target_platform,
      transformer: metadata.transformer || 'default', // default, custom
      config: metadata.config || {},
      created_at: new Date().toISOString(),
      status: 'active'
    };
    this.saveConfig();
    return this.config.bridges[bridgeId];
  }

  // Export persona for federation
  exportPersona(persona, format = 'json') {
    const federated = {
      federation: {
        version: this.config.version,
        exported_at: new Date().toISOString(),
        source: this.config.nodes[persona._node_id]?.name || 'unknown'
      },
      persona: {
        id: persona.id,
        version: persona.version,
        metadata: persona.metadata,
        traits: persona.traits,
        capabilities: persona.capabilities,
        external_refs: persona.external_refs,
        extensions: persona.extensions
      }
    };

    if (format === 'yaml') {
      const yaml = require('js-yaml');
      return yaml.dump(federated, { lineWidth: 120 });
    }
    return JSON.stringify(federated, null, 2);
  }

  // Import persona from federation
  importPersona(federatedData, format = 'json') {
    let data;
    if (format === 'yaml') {
      const yaml = require('js-yaml');
      data = yaml.load(federatedData);
    } else {
      data = typeof federatedData === 'string' ? JSON.parse(federatedData) : federatedData;
    }

    if (!data.persona) {
      throw new Error('Invalid federated persona format: missing persona object');
    }

    // Verify source node
    if (data.federation?.source) {
      const node = Object.values(this.config.nodes).find(n => n.name === data.federation.source);
      if (!node || node.status !== 'active') {
        throw new Error(`Source node ${data.federation.source} not active or not found`);
      }
    }

    return data.persona;
  }

  // Transform persona between platforms (via bridge)
  transformPersona(persona, bridgeId) {
    const bridge = this.config.bridges[bridgeId];
    if (!bridge) throw new Error(`Bridge ${bridgeId} not found`);

    if (bridge.transformer === 'default') {
      // Default transformation: ensure required fields
      return {
        id: persona.id || crypto.randomUUID(),
        name: persona.metadata?.name || 'Unknown',
        platform: bridge.target_platform,
        traits: persona.traits || {},
        config: persona
      };
    }

    // Custom transformer logic would go here
    throw new Error(`Custom transformer ${bridge.transformer} not implemented`);
  }

  // Sync personas across nodes (mock)
  async syncPersonas(nodeId, personas) {
    const node = this.config.nodes[nodeId];
    if (!node) throw new Error(`Node ${nodeId} not found`);

    // Mock sync: update last_seen
    node.last_seen = new Date().toISOString();
    this.saveConfig();

    return {
      node_id: nodeId,
      synced_count: personas.length,
      timestamp: new Date().toISOString()
    };
  }

  // Get federation stats
  getStats() {
    return {
      ...this.config.stats,
      active_nodes: Object.values(this.config.nodes).filter(n => n.status === 'active').length,
      active_bridges: Object.values(this.config.bridges).filter(b => b.status === 'active').mesh
    };
  }

  // Export federation manifest (for sharing)
  exportManifest() {
    return {
      version: this.config.version,
      exported_at: new Date().toISOString(),
      nodes: Object.values(this.config.nodes)
        .filter(n => n.status === 'active')
        .map(n => ({
          id: n.id,
          name: n.name,
          url: n.url,
          api_endpoint: n.api_endpoint
        })),
      bridges: Object.values(this.config.bridges)
        .filter(b => b.status === 'active')
        .map(b => ({
          id: b.id,
          name: b.name,
          source: b.source_platform,
          target: b.target_platform
        }))
    };
  }
}

module.exports = FederationProtocol;
