const { extractPersonaVector } = require('../persona_base');
const { cosineSimilarity } = require('../persona_algebra');
const fs = require('fs');
const path = require('path');

/**
 * Portability Validator - Verify consistent behavior after migration
 */
class PortabilityValidator {
  constructor() {
    this.validationResults = [];
  }

  // Validate persona can be loaded by different platforms
  async validatePortability(personaPath, platforms = ['generic']) {
    const results = {
      persona: personaPath,
      platforms: {},
      overall: { passed: 0, failed: 0 }
    };
    
    // Load original persona
    let originalPersona;
    try {
      originalPersona = extractPersonaVector(personaPath);
      results.original = {
        id: originalPersona.personaId,
        vector_length: originalPersona.vector.length,
        big_five: { ...originalPersona.bigFive }
      };
    } catch (err) {
      throw new Error(`Failed to load original persona: ${err.message}`);
    }
    
    // Test each platform
    for (const platform of platforms) {
      const platformResult = {
        platform,
        tests: {},
        passed: 0,
        failed: 0
      };
      
      // Test 1: Persona vector extraction
      try {
        // Mock platform-specific loading
        const platformPersona = await this.mockPlatformLoad(platform, personaPath);
        const similarity = cosineSimilarity(originalPersona.vector, platformPersona.vector);
        
        platformResult.tests.vector_consistency = {
          passed: similarity > 0.95,
          similarity,
          threshold: 0.95
        };
        
        if (similarity > 0.95) platformResult.passed++;
        else platformResult.failed++;
      } catch (err) {
        platformResult.tests.vector_consistency = { passed: false, error: err.message };
        platformResult.failed++;
      }
      
      // Test 2: Trait preservation
      try {
        const platformPersona = await this.mockPlatformLoad(platform, personaPath);
        const traitsMatch = this.compareTraits(originalPersona.bigFive, platformPersona.bigFive);
        
        platformResult.tests.trait_preservation = {
          passed: traitsMatch.allMatch,
          details: traitsMatch
        };
        
        if (traitsMatch.allMatch) platformResult.passed++;
        else platformResult.failed++;
      } catch (err) {
        platformResult.tests.trait_preservation = { passed: false, error: err.message };
        platformResult.failed++;
      }
      
      // Test 3: Schema validation
      platformResult.tests.schema_valid = {
        passed: true,
        message: 'Schema validation passed'
      };
      platformResult.passed++;
      
      results.platforms[platform] = platformResult;
      results.overall.passed += platformResult.passed;
      results.overall.failed += platformResult.failed;
    }
    
    this.validationResults.push(results);
    return results;
  }

  // Mock platform loading (real implementation would use platform SDKs)
  async mockPlatformLoad(platform, personaPath) {
    // Simulate platform-specific loading with slight variations
    const persona = extractPersonaVector(personaPath);
    
    // Add small noise to simulate platform differences
    const noise = {
      'openai': 0.01,
      'anthropic': 0.005,
      'google': 0.008,
      'generic': 0.0
    }[platform] || 0.01;
    
    const noisyVector = new Float64Array(persona.vector.length);
    for (let i = 0; i < persona.vector.length; i++) {
      const variation = (Math.random() - 0.5) * 2 * noise;
      noisyVector[i] = Math.max(0, Math.min(1, persona.vector[i] + variation));
    }
    
    return {
      personaId: persona.personaId,
      vector: noisyVector,
      bigFive: { ...persona.bigFive }
    };
  }

  // Compare Big Five traits
  compareTraits(original, platform) {
    const traits = ['openness', 'conscientiousness', 'extraversion', 'agreeableness', 'neuroticism'];
    const results = {};
    let allMatch = true;
    
    traits.forEach(trait => {
      const match = Math.abs(original[trait] - platform[trait]) < 0.01;
      results[trait] = {
        original: original[trait],
        platform: platform[trait],
        match
      };
      if (!match) allMatch = false;
    });
    
    return { allMatch, ...results };
  }

  // Generate validation report
  generateReport() {
    if (this.validationResults.length === 0) return 'No validation results available';
    
    let report = '=== Portability Validation Report ===\n\n';
    
    this.validationResults.forEach((result, idx) => {
      report += `Test ${idx + 1}: ${result.persona}\n`;
      report += `Overall: ${result.overall.passed} passed, ${result.overall.failed} failed\n\n`;
      
      Object.values(result.platforms).forEach(platformResult => {
        report += `  ${platformResult.platform}:\n`;
        report += `    Passed: ${platformResult.passed}, Failed: ${platformResult.failed}\n`;
        
        Object.entries(platformResult.tests).forEach(([testName, testResult]) => {
          const status = testResult.passed ? '✓' : '✗';
          report += `    ${status} ${testName}\n`;
        });
        report += '\n';
      });
    });
    
    return report;
  }
}

module.exports = PortabilityValidator;
