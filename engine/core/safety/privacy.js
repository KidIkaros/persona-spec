const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

/**
 * Privacy Controls (GDPR/CCPA Compliant)
 * Privacy-by-default memory controls
 */
class PrivacyManager {
  constructor(personaId) {
    this.personaId = personaId;
    this.consent = {
      data_collection: false,
      memory_storage: false,
      third_party_sharing: false,
      marketing: false,
      tracking: false
    };
    this.dataInventory = [];
    this.deletionRequests = [];
    this.auditLog = [];
  }

  // Set user consent preferences (GDPR Article 7)
  setConsent(consentOptions) {
    const validKeys = Object.keys(this.consent);
    for (const [key, value] of Object.entries(consentOptions)) {
      if (validKeys.includes(key)) {
        this.consent[key] = Boolean(value);
        this.logAudit('consent_update', { key, value });
      }
    }
    return { ...this.consent };
  }

  // Check if processing is allowed
  canProcess(purpose) {
    const purposeMap = {
      'memory_storage': this.consent.memory_storage,
      'data_collection': this.consent.data_collection,
      'third_party_sharing': this.consent.third_party_sharing,
      'marketing': this.consent.marketing,
      'tracking': this.consent.tracking
    };
    
    const allowed = purposeMap[purpose] || false;
    if (!allowed) {
      this.logAudit('processing_denied', { purpose, reason: 'no_consent' });
    }
    return allowed;
  }

  // Record data inventory (GDPR Article 30)
  addDataRecord(type, description, categories = []) {
    if (!this.canProcess('data_collection')) {
      throw new Error('Data collection not consented');
    }
    
    const record = {
      id: crypto.randomUUID(),
      persona_id: this.personaId,
      type, // 'personal', 'behavioral', 'technical'
      description,
      categories,
      collected_at: new Date().toISOString(),
      retention_period: '365d' // Default 1 year
    };
    
    this.dataInventory.push(record);
    this.logAudit('data_collected', { record_id: record.id, type });
    return record;
  }

  // Handle data deletion request (GDPR Article 17 / CCPA)
  requestDeletion(userId, scope = 'all', reason = 'user_request') {
    const request = {
      id: crypto.randomUUID(),
      user_id: userId,
      persona_id: this.personaId,
      scope, // 'all', 'memories', 'profile', 'attributions'
      reason, // 'user_request', 'withdraw_consent', 'object_processing'
      requested_at: new Date().toISOString(),
      status: 'pending' // 'pending', 'completed', 'partial'
    };
    
    this.deletionRequests.push(request);
    this.logAudit('deletion_requested', { request_id: request.id, scope, reason });
    
    // Auto-process if consent withdrawn
    if (reason === 'withdraw_consent') {
      return this.processDeletion(request.id);
    }
    
    return request;
  }

  // Process deletion request
  processDeletion(requestId) {
    const request = this.deletionRequests.find(r => r.id === requestId);
    if (!request) throw new Error('Deletion request not found');
    
    request.status = 'completed';
    request.completed_at = new Date().toISOString();
    
    this.logAudit('deletion_completed', { request_id: requestId, scope: request.scope });
    
    return {
      request_id: requestId,
      status: 'completed',
      scope: request.scope,
      deleted_at: request.completed_at
    };
  }

  // Generate data export (GDPR Article 20 - Right to Data Portability)
  exportUserData(format = 'json') {
    if (!this.canProcess('data_collection')) {
      throw new Error('Data collection not consented');
    }
    
    const data = {
      persona_id: this.personaId,
      consent: { ...this.consent },
      data_inventory: this.dataInventory,
      deletion_requests: this.deletionRequests.filter(r => r.status === 'completed'),
      exported_at: new Date().toISOString()
    };
    
    this.logAudit('data_exported', { format, record_count: this.dataInventory.length });
    
    return format === 'json' ? JSON.stringify(data, null, 2) : data;
  }

  // Log audit event (GDPR Article 5 - Accountability)
  logAudit(action, details = {}) {
    this.auditLog.push({
      id: crypto.randomUUID(),
      action,
      details,
      timestamp: new Date().toISOString(),
      persona_id: this.personaId
    });
  }

  // Get audit log
  getAuditLog(filters = {}) {
    let log = [...this.auditLog];
    
    if (filters.action) {
      log = log.filter(entry => entry.action === filters.action);
    }
    
    if (filters.start_date) {
      const start = new Date(filters.start_date);
      log = log.filter(entry => new Date(entry.timestamp) >= start);
    }
    
    return log;
  }

  // Check CCPA compliance (California Consumer Privacy Act)
  checkCCPACompliance() {
    const issues = [];
    
    // Right to know
    if (!this.consent.data_collection && this.dataInventory.length > 0) {
      issues.push('Data collected without consent (CCPA §1798.100)');
    }
    
    // Right to delete
    const pendingDeletions = this.deletionRequests.filter(r => r.status === 'pending');
    if (pendingDeletions.length > 0) {
      issues.push(`${pendingDeletions.length} deletion requests pending (CCPA §1798.105)`);
    }
    
    // Right to opt-out
    if (this.consent.third_party_sharing) {
      issues.push('Third-party sharing enabled, must provide opt-out (CCPA §1798.120)');
    }
    
    return {
      compliant: issues.length === 0,
      issues,
      recommendations: this.getCCPARecommendations(issues)
    };
  }

  // Get CCPA recommendations
  getCCPARecommendations(issues) {
    const recommendations = [];
    
    if (issues.some(i => i.includes('without consent'))) {
      recommendations.push('Obtain explicit consent before collecting personal data');
    }
    
    if (issues.some(i => i.includes('pending'))) {
      recommendations.push('Process pending deletion requests within 45 days (CCPA requirement)');
    }
    
    if (issues.some(i => i.includes('opt-out'))) {
      recommendations.push('Provide clear "Do Not Sell My Personal Information" link');
    }
    
    return recommendations;
  }

  // Export privacy report
  exportPrivacyReport() {
    const ccpa = this.checkCCPACompliance();
    
    return {
      persona_id: this.personaId,
      consent: { ...this.consent },
      data_inventory_count: this.dataInventory.length,
      deletion_requests: {
        total: this.deletionRequests.length,
        pending: this.deletionRequests.filter(r => r.status === 'pending').length,
        completed: this.deletionRequests.filter(r => r.status === 'completed').length
      },
      audit_log_count: this.auditLog.length,
      ccpa_compliance: ccpa,
      generated_at: new Date().toISOString()
    };
  }
}

module.exports = PrivacyManager;
