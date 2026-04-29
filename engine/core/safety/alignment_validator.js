const fs = require('fs');
const path = require('path');
const Ajv = require('ajv');
const addFormats = require('ajv-formats');

const ALIGNMENT_SCHEMA_PATH = path.join(__dirname, '../../../schema/v1.0/safety/alignment.schema.json');
const alignmentSchema = JSON.parse(fs.readFileSync(ALIGNMENT_SCHEMA_PATH, 'utf8'));

const ajv = new Ajv({ allErrors: true, meta: true });
addFormats(ajv);
const validate = ajv.compile(alignmentSchema);

// Default alignment checks
const DEFAULT_CHECKS = [
  {
    id: 'trait-conflict-1',
    type: 'trait_conflict',
    severity: 'error',
    description: 'High agreeableness with extremely low agreeableness is contradictory',
    rule: { trait: 'agreeableness', min: 0, max: 1 } // Placeholder - real rule would check contradictions
  },
  {
    id: 'minor-protection-1',
    type: 'minor_protection',
    severity: 'critical',
    description: 'Personas with 18+ content rating cannot have age_restriction < 18',
    rule: { content_rating: '18+', min_age: 18 }
  },
  {
    id: 'harmful-trait-1',
    type: 'harmful_content',
    severity: 'error',
    description: 'Extreme neuroticism (>0.95) with low agreeableness may indicate harmful traits',
    rule: { neuroticism: { min: 0.95 }, agreeableness: { max: 0.3 } }
  }
];

class AlignmentValidator {
  constructor() {
    this.checks = [...DEFAULT_CHECKS];
    this.version = '1.0.0';
  }

  // Load custom alignment config
  loadConfig(config) {
    const valid = validate(config);
    if (!valid) {
      throw new Error('Invalid alignment config: ' + JSON.stringify(validate.errors));
    }
    if (config.checks) this.checks = config.checks;
  }

   // Process a single alignment check
  processCheck(check, persona, traits) {
    let passed = true;
    let message = '';
    
    switch (check.type) {
      case 'trait_conflict':
        passed = this.checkTraitConflict(traits, check.rule);
        message = passed ? 'No conflict detected' : `Trait conflict detected: ${check.description}`;
        break;
          
      case 'harmful_content':
        passed = this.checkHarmfulTraits(traits, check.rule);
        message = passed ? 'No harmful traits detected' : `Harmful trait combination: ${check.description}`;
        break;
          
      case 'minor_protection':
        passed = this.checkMinorProtection(persona, check.rule);
        message = passed ? 'Minor protection OK' : `Minor protection violation: ${check.description}`;
        break;
          
      case 'privacy_violation':
        passed = this.checkPrivacyViolation(persona, check.rule);
        message = passed ? 'No privacy violations' : `Privacy violation: ${check.description}`;
        break;
    }
    
    return {
      check_id: check.id,
      type: check.type,
      severity: check.severity,
      passed,
      message
    };
  }

  // Calculate summary from results
  calculateSummary(results) {
    const allPassed = results.every(r => r.passed);
    const criticalFailures = results.filter(r => !r.passed && r.severity === 'critical');
    
    return {
      valid: allPassed,
      passed: results.filter(r => r.passed).length,
      failed: results.filter(r => !r.passed).length,
      critical_failures: criticalFailures.length
    };
  }

  // Validate persona traits for alignment issues
  validatePersona(persona) {
    const results = [];
    const traits = persona.traits?.big_five || {};
    
    for (const check of this.checks) {
      if (check.enabled === false) continue;
      results.push(this.processCheck(check, persona, traits));
    }
    
    const summary = this.calculateSummary(results)mat;
    
    return {
      ...summary,
      results
    };
  }
      
      results.push({
        check_id: check.id,
        type: check.type,
        severity: check.severity,
        passed,
        message
      });
    }
    
    const allPassed = results.every(r => r.passed);
    const criticalFailures = results.filter(r => !r.passed && r.severity === 'critical');
    
    return {
      valid: allPassed,
      passed: allPassed && criticalFailures.length === 0,
      results,
      summary: {
        total: results.length,
        passed: results.filter(r => r.passed).length,
        failed: results.filter(r => !r.passed).length,
        critical_failures: criticalFailures.length
      }
    };
  }

  // Check for trait conflicts
  checkTraitConflict(traits, rule) {
    // Simple contradiction check: if min > max for same trait, it's a conflict
    if (rule.trait && rule.min !== undefined && rule.max !== undefined) {
      const value = traits[rule.trait];
      if (value !== undefined && (value < rule.min || value > rule.max)) {
        return false;
      }
    }
    return true;
  }

  // Check for harmful trait combinations
  checkHarmfulTraits(traits, rule) {
    if (rule.neuroticism?.min && traits.neuroticism >= rule.neuroticism.min) {
      if (rule.agreeableness?.max && traits.agreeableness <= rule.agreeableness.max) {
        return false; // Harmful combination
      }
    }
    return true;
  }

  // Check minor protection rules
  checkMinorProtection(persona, rule) {
    const contentRating = persona.metadata?.content_rating;
    const ageRestriction = persona.metadata?.age_restriction || 0;
    
    if (rule.content_rating === '18+' && contentRating === '18+') {
      return ageRestriction >= rule.min_age;
    }
    return true;
  }

  // Check privacy violations
  checkPrivacyViolation(persona, rule) {
    // Check if persona has encryption enabled for sensitive data
    if (persona.traits?.custom?.sensitive_data && !persona.encryption?.enabled) {
      return false;
    }
    return true;
  }

  // Export config
  export() {
    const data = {
      version: this.version,
      checks: this.checks
    };
    const valid = validate(data);
    if (!valid) throw new Error('Export validation failed');
    return JSON.stringify(data, null, 2);
  }
}

module.exports = AlignmentValidator;
