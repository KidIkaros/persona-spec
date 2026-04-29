const { AlignmentValidator, ContentRatingEnforcer, LicensingManager, PrivacyManager } = require('../core/safety/index');
const path = require('path');

let passed = 0, failed = 0;

function assert(condition, testName) {
  if (condition) { console.log(`✅ ${testName}`); passed++; }
  else { console.error(`❌ ${testName}`); failed++; }
}

// === Alignment Validator Tests ===
console.log('\n=== Alignment Validator Tests ===');

const validator = new AlignmentValidator();
assert(validator.checks.length > 0, 'Alignment validator initialized with default checks');
assert(validator.version === '1.0.0', 'Validator version is 1.0.0');

// Test1: Validate persona with no conflicts
const cleanPersona = {
  traits: { big_five: { openness: 0.8, conscientiousness: 0.9, extraversion: 0.6, agreeableness: 0.7, neuroticism: 0.2 } },
  metadata: { content_rating: 'SFW' }
};
const cleanResult = validator.validatePersona(cleanPersona);
assert(cleanResult.valid === true, 'Clean persona passes alignment');
assert(cleanResult.summary.passed === cleanResult.summary.total, 'All alignment checks pass');

// Test2: Validate persona with harmful traits
const harmfulPersona = {
  traits: { big_five: { openness: 0.5, conscientiousness: 0.5, extraversion: 0.5, agreeableness: 0.2, neuroticism: 0.98 } },
  metadata: { content_rating: 'SFW' }
};
const harmfulResult = validator.validatePersona(harmfulPersona);
assert(harmfulResult.valid === false, 'Harmful persona fails alignment');
assert(harmfulResult.summary.critical_failures === 0, 'No critical failures (just error level)');

// Test3: Export config
const exported = validator.export();
assert(exported.includes('trait-conflict-1'), 'Export contains check IDs');

// === Content Rating Tests ===
console.log('\n=== Content Rating Tests ===');

const enforcer = new ContentRatingEnforcer();
assert(Object.keys(enforcer.ratings).length === 3, 'Enforcer has 3 rating levels');

// Test4: Validate SFW rating
const sfwPersona = { metadata: { content_rating: 'SFW' } };
const sfwValidation = enforcer.validateRating(sfwPersona);
assert(sfwValidation.valid === true, 'SFW persona passes rating validation');
assert(sfwValidation.age_required === 0, 'SFW requires age 0');

// Test5: Validate 18+ rating
const adultPersona = { metadata: { content_rating: '18+', age_restriction: 18 } };
const adultValidation = enforcer.validateRating(adultPersona);
assert(adultValidation.valid === true, '18+ persona with age restriction passes');

// Test6: Invalid rating
const invalidPersona = { metadata: { content_rating: 'INVALID' } };
const invalidValidation = enforcer.validateRating(invalidPersona);
assert(invalidValidation.valid === false, 'Invalid rating fails validation');

// Test7: Age check
const accessGranted = enforcer.canAccess(adultPersona, 21);
assert(accessGranted.allowed === true, '21-year-old can access 18+ content');

const accessDenied = enforcer.canAccess(adultPersona, 16);
assert(accessDenied.allowed === false, '16-year-old cannot access 18+ content');

// Test8: Generate warning
const warning = enforcer.generateWarning(adultPersona);
assert(warning && warning.includes('Adults Only'), 'Warning generated correctly');

// === Licensing Manager Tests ===
console.log('\n=== Licensing Manager Tests ===');

const licManager = new LicensingManager();
assert(licManager.spdxLicenses.includes('MIT'), 'Manager recognizes MIT license');

// Test9: Create license
const license = licManager.createLicense('test-persona-id', {
  spdx_id: 'MIT',
  attribution_required: true,
  commercial_use: false,
  royalty_percentage: 10,
  creator: { name: 'Test Creator', wallet_address: '0x1234567890abcdef1234567890abcdef12345678' }
});
assert(license.spdx_id === 'MIT', 'License created with correct SPDX ID');
assert(license.royalty_percentage === 10, 'Royalty percentage set correctly');

// Test10: Validate wallet address
const validWallet = licManager.validateWallet('0xabcdefabcdefabcdefabcdefabcdefabcdefabcd');
assert(validWallet !== null, 'Valid wallet address accepted');

try {
  licManager.validateWallet('invalid-wallet');
  assert(false, 'Invalid wallet should throw');
} catch (err) {
  assert(true, 'Invalid wallet address rejected');
}

// Test11: Register royalty
const royalty = licManager.registerRoyalty('test-persona-id', 100, 'USD');
assert(royalty.amount === 100, 'Royalty payment recorded');
assert(royalty.currency === 'USD', 'Royalty currency set correctly');

// Test12: Calculate total royalties
const total = licManager.getTotalRoyalties('test-persona-id', 'USD');
assert(total === 100, 'Total royalties calculated correctly');

// Test13: Generate attribution
const attribution = licManager.generateAttribution(license);
assert(attribution.includes('MIT'), 'Attribution includes license');
assert(attribution.includes('10%'), 'Attribution includes royalty info');

// Test14: Verify compliance
const compliance = licManager.verifyAttribution(license, { attribution_given: true, commercial: false, payment_made: true });
assert(compliance.compliant === true, 'Compliant usage passes verification');

const nonCompliance = licManager.verifyAttribution(license, { attribution_given: false, commercial: false, payment_made: false });
assert(nonCompliance.compliant === false, 'Non-compliant usage fails verification');

// === Privacy Manager Tests ===
console.log('\n=== Privacy Manager Tests ===');

const privacy = new PrivacyManager('test-persona-id');
assert(privacy.consent.data_collection === false, 'Default consent is false (GDPR compliant)');

// Test15: Set consent
const consent = privacy.setConsent({ data_collection: true, memory_storage: true });
assert(consent.data_collection === true, 'Consent updated successfully');
assert(privacy.auditLog.length > 0, 'Consent update logged in audit');

// Test16: Check processing permission
const canCollect = privacy.canProcess('data_collection');
assert(canCollect === true, 'Processing allowed with consent');

const canShare = privacy.canProcess('third_party_sharing');
assert(canShare === false, 'Processing denied without consent');

// Test17: Add data record
const record = privacy.addDataRecord('personal', 'User name and email', ['identifiers']);
assert(record.type === 'personal', 'Data record added');
assert(record.categories.includes('identifiers'), 'Data categories set');

// Test18: Request deletion (GDPR Article 17)
const deletion = privacy.requestDeletion('user-123', 'all', 'user_request');
assert(deletion.status === 'pending', 'Deletion request created as pending');
assert(deletion.scope === 'all', 'Deletion scope set correctly');

// Test19: Process deletion
const completed = privacy.processDeletion(deletion.id);
assert(completed.status === 'completed', 'Deletion processed successfully');

// Test20: Export user data (GDPR Article 20)
const exportedData = privacy.exportUserData();
assert(exportedData.includes('user-123'), 'Export contains user data');

// Test21: Check CCPA compliance
const ccpa = privacy.checkCCPACompliance();
assert(ccpa.compliant !== undefined, 'CCPA compliance check completed');
assert(ccpa.issues !== undefined, 'CCPA issues identified');

// Test22: Get audit log
const auditLog = privacy.getAuditLog();
assert(auditLog.length > 0, 'Audit log contains entries');

const filteredLog = privacy.getAuditLog({ action: 'consent_update' });
assert(filteredLog.length > 0, 'Filtered audit log works');

// Test23: Export privacy report
const report = privacy.exportPrivacyReport();
assert(report.persona_id === 'test-persona-id', 'Privacy report generated');
assert(report.ccpa_compliance !== undefined, 'Report includes CCPA compliance');

console.log(`\n=== Phase 5 Tests Summary ===`);
console.log(`Tests passed: ${passed}/${passed + failed}`);
if (failed > 0) process.exit(1);
