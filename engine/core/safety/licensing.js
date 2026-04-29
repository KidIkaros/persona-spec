const crypto = require('crypto');

/**
 * Licensing & Royalty Module
 * Creator attribution, cross-platform monetization
 */
class LicensingManager {
  constructor() {
    this.spdxLicenses = [
      'MIT', 'Apache-2.0', 'GPL-3.0', 'BSD-3-Clause', 
      'CC0-1.0', 'CC-BY-4.0', 'CC-BY-SA-4.0', 'CC-BY-NC-4.0'
    ];
    this.royaltyRegistry = new Map();
  }

  // Validate license SPDX ID
  validateLicense(spdxId) {
    return this.spdxLicenses.includes(spdxId) || spdxId === 'proprietary';
  }

  // Create licensing config for persona
  createLicense(personaId, config) {
    const license = {
      persona_id: personaId,
      spdx_id: config.spdx_id || 'MIT',
      attribution_required: config.attribution_required !== false,
      commercial_use: config.commercial_use || false,
      royalty_percentage: Math.max(0, Math.min(100, config.royalty_percentage || 0)),
      creator: {
        name: config.creator?.name || 'Unknown',
        url: config.creator?.url || null,
        wallet_address: this.validateWallet(config.creator?.wallet_address)
      },
      created_at: new Date().toISOString(),
      version: '1.0.0'
    };
    
    if (!this.validateLicense(license.spdx_id)) {
      throw new Error(`Invalid SPDX license: ${license.spdx_id}`);
    }
    
    return license;
  }

  // Validate Ethereum wallet address
  validateWallet(address) {
    if (!address) return null;
    const regex = /^0x[a-fA-F0-9]{40}$/;
    if (!regex.test(address)) {
      throw new Error('Invalid wallet address format (must be 0x-prefixed 40 hex chars)');
    }
    return address.toLowerCase();
  }

  // Register royalty payment
  registerRoyalty(personaId, amount, currency = 'USD', payerId = null) {
    if (!this.royaltyRegistry.has(personaId)) {
      this.royaltyRegistry.set(personaId, []);
    }
    
    const payment = {
      id: crypto.randomUUID(),
      persona_id: personaId,
      amount,
      currency,
      payer_id: payerId,
      timestamp: new Date().toISOString()
    };
    
    this.royaltyRegistry.get(personaId).push(payment);
    return payment;
  }

  // Calculate total royalties earned
  getTotalRoyalties(personaId, currency = 'USD') {
    const payments = this.royaltyRegistry.get(personaId) || [];
    return payments
      .filter(p => p.currency === currency)
      .reduce((sum, p) => sum + p.amount, 0);
  }

  // Generate attribution text
  generateAttribution(license) {
    let text = `Persona licensed under ${license.spdx_id}`;
    
    if (license.creator?.name) {
      text += ` by ${license.creator.name}`;
    }
    
    if (license.attribution_required) {
      text += '. Attribution required.';
    }
    
    if (license.commercial_use) {
      text += ' Commercial use allowed.';
    } else {
      text += ' Non-commercial use only.';
    }
    
    if (license.royalty_percentage > 0) {
      text += ` Royalties: ${license.royalty_percentage}% to creator.`;
    }
    
    return text;
  }

  // Verify attribution compliance
  verifyAttribution(persona, usageContext = {}) {
    // Handle both persona objects (with metadata.license) and license objects directly
    const license = persona.spdx_id ? persona : persona.metadata?.license;
    if (!license) return { compliant: true, message: 'No license specified' };
    
    const results = {
      compliant: true,
      checks: [],
      license: license.spdx_id
    };
    
    // Check attribution
    if (license.attribution_required && !usageContext.attribution_given) {
      results.compliant = false;
      results.checks.push({ check: 'attribution', passed: false, message: 'Attribution required but not provided' });
    } else {
      results.checks.push({ check: 'attribution', passed: true });
    }
    
    // Check commercial use
    if (!license.commercial_use && usageContext.commercial === true) {
      results.compliant = false;
      results.checks.push({ check: 'commercial', passed: false, message: 'Commercial use not allowed' });
    } else {
      results.checks.push({ check: 'commercial', passed: true });
    }
    
    // Check royalties
    if (license.royalty_percentage > 0 && usageContext.payment_made !== true) {
      results.compliant = false;
      results.checks.push({ check: 'royalty', passed: false, message: 'Royalty payment required' });
    } else {
      results.checks.push({ check: 'royalty', passed: true });
    }
    
    return results;
  }
}

module.exports = LicensingManager;
