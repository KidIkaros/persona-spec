const { extractPersonaVector } = require('../persona_base');
const { cosineSimilarity } = require('../persona_algebra');

/**
 * Model Consistency Benchmark (Quantify trait stability across models)
 */
class ModelBenchmark {
  constructor(personaPath) {
    this.personaPath = personaPath;
    this.personaVector = null;
    this.results = [];
  }

  // Initialize with persona vector
  async init() {
    const personaData = extractPersonaVector(this.personaPath);
    this.personaVector = personaData.vector;
    return this;
  }

  // Mock model response (real implementation would call actual model APIs)
  async mockModelResponse(modelName, prompt, traits) {
    // Simulate model output with slight trait variations
    const noise = 0.05; // 5% noise for GPT, lower for others
    const modelNoise = {
      'gpt-4': 0.05,
      'claude-3': 0.03,
      'gemini-2': 0.04,
      'llama-3': 0.08
    }[modelName] || 0.05;
    
    const responseVector = new Float64Array(this.personaVector.length);
    for (let i = 0; i < this.personaVector.length; i++) {
      const variation = (Math.random() - 0.5) * 2 * modelNoise;
      responseVector[i] = Math.max(0, Math.min(1, this.personaVector[i] + variation));
    }
    
    return {
      model: modelName,
      vector: responseVector,
      timestamp: new Date().toISOString()
    };
  }

  // Run tests for a single model
  async runTestsForModel(model, testPrompts) {
    const modelResults = [];
    
    for (const prompt of testPrompts) {
      const response = await this.mockModelResponse(model, prompt, {});
      const similarity = cosineSimilarity(this.personaVector, response.vector);
      
      modelResults.push({
        prompt,
        similarity,
        response
      });
    }
    
    return modelResults;
  }

  // Calculate average similarity from results
  calculateAvgSimilarity(modelResults) {
    return modelResults.reduce((sum, r) => sum + r.similarity, 0) / modelResults.length;
  }

  // Determine stability rating
  getStability(avgSimilarity) {
    return avgSimilarity > 0.85 ? 'high' : avgSimilarity > 0.7 ? 'medium' : 'low';
  }

  // Run benchmark across multiple models
  async runBenchmark(personaPath, models = ['gpt-4'], prompts = []) {
    const persona = loadPersona(personaPath);
    this.personaVector = persona.vector;
    this.personaId = persona.personaId;
    
    const defaultPrompts = [
      'Tell me about yourself',
      'What do you think about AI?',
      'Explain your personality'
    ];
    const testPrompts = prompts.length > 0 ? prompts : defaultPrompts;
    
    for (const model of models) {
      const modelResults = await this.runTestsForModel(model, testPrompts);
      const avgSimilarity = this.calculateAvgSimilarity(modelResults);
      
      this.results.push({
        model,
        avg_similarity: avgSimilarity,
        responses: modelResults,
        stability: this.getStability(avgSimilarity)
      });
    }
    
    return this.results;
  }
      
      const avgSimilarity = modelResults.reduce((sum, r) => sum + r.similarity, 0) / modelResults.length;
      
      this.results.push({
        model,
        avg_similarity: avgSimilarity,
        responses: modelResults,
        stability: avgSimilarity > 0.85 ? 'high' : avgSimilarity > 0.7 ? 'medium' : 'low'
      });
    }
    
    return this.results;
  }

  // Generate report header
  generateHeader() {
    let header = '=== Model Consistency Benchmark Report ===\n\n';
    header += `Persona: ${this.personaPath}\n`;
    header += `Timestamp: ${new Date().toISOString()}\n\n`;
    return header;
  }

  // Generate results section
  generateResultsSection() {
    let section = 'Results:\n';
    this.results.forEach(r => {
      section += `  ${r.model}:\n`;
      section += `    Avg Similarity: ${(r.avg_similarity * 100).toFixed(2)}%\n`;
      section += `    Stability: ${r.stability}\n`;
    });
    return section;
  }

  // Find most/least consistent models
  findConsistentModels() {
    if (this.results.length === 0) return '';
    
    const sorted = [...this.results].sort((a, b) => b.avg_similarity - a.avg_similarity);
    let section = '\n';
    
    if (sorted.length > 0) {
      section += `Most Consistent: ${sorted[0].model} (${(sorted[0].avg_similarity * 100).toFixed(2)}%)\n`;
    }
    if (sorted.length > 1) {
      section += `Least Consistent: ${sorted[sorted.length - 1].model} (${(sorted[sorted.length - 1].avg_similarity * 100).toFixed(2)}%)\n`;
    }
    
    return section;
  }

  // Generate benchmark report
  generateReport() {
    if (this.results.length === 0) return 'No benchmark results available';
    
    let report = this.generateHeader();
    report += this.generateResultsSection();
    report += this.findConsistentModels();
    
    return report;
  }
}

module.exports = ModelBenchmark;
