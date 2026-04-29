const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const Ajv = require('ajv');
const addFormats = require('ajv-formats');

const TOOL_SCHEMA_PATH = path.join(__dirname, '../../../schema/v1.0/portability/tool_registry.schema.json');
const toolSchema = JSON.parse(fs.readFileSync(TOOL_SCHEMA_PATH, 'utf8'));

const ajv = new Ajv({ allErrors: true, meta: true });
addFormats(ajv);
const validate = ajv.compile(toolSchema);

class ToolRegistry {
  constructor() {
    this.tools = new Map();
    this.categories = new Map();
    this.version = '1.0.0';
  }

  // Register a tool
  register(tool) {
    const valid = validate({ version: this.version, tools: [tool] });
    if (!valid) {
      throw new Error('Invalid tool definition: ' + JSON.stringify(validate.errors));
    }
    
    this.tools.set(tool.id, {
      ...tool,
      registered_at: new Date().toISOString()
    });
    
    // Index by categories
    if (tool.categories) {
      tool.categories.forEach(cat => {
        if (!this.categories.has(cat)) {
          this.categories.set(cat, { name: cat, tools: new Set() });
        }
        this.categories.get(cat).tools.add(tool.id);
      });
    }
    
    return tool.id;
  }

  // Get tool by ID
  get(toolId) {
    return this.tools.get(toolId) || null;
  }

  // Search tools by platform
  getByPlatform(platform) {
    return Array.from(this.tools.values()).filter(t => 
      t.platforms && t.platforms.includes(platform)
    );
  }

  // Search tools by category
  getByCategory(category) {
    const catData = this.categories.get(category);
    if (!catData || !catData.tools) return [];
    return Array.from(catData.tools).map(id => this.tools.get(id)).filter(Boolean);
  }

  // List all tools
  list() {
    return Array.from(this.tools.values());
  }

  // Validate tool call against schema
  validateCall(toolId, params) {
    const tool = this.tools.get(toolId);
    if (!tool) throw new Error(`Tool ${toolId} not found`);
    
    const toolValidate = ajv.compile(tool.schema);
    const valid = toolValidate(params);
    
    return {
      valid,
      errors: valid ? null : toolValidate.errors
    };
  }

  // Export registry
  export() {
    const data = {
      version: this.version,
      tools: this.list(),
      categories: Object.fromEntries(
        Array.from(this.categories.entries()).map(([k, v]) => [
          k,
          { name: v.name || k, description: `${v.name || k} tools` }
        ])
      )
    };
    
    const valid = validate(data);
    if (!valid) throw new Error('Export validation failed: ' + JSON.stringify(validate.errors));
    
    return JSON.stringify(data, null, 2);
  }

  // Load from exported data
  static load(data) {
    const parsed = typeof data === 'string' ? JSON.parse(data) : data;
    const registry = new ToolRegistry();
    
    parsed.tools.forEach(tool => registry.register(tool));
    // Categories are rebuilt from tools during register(), no need to load from export
    
    return registry;
  }
}

module.exports = ToolRegistry;
