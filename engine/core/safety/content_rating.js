const crypto = require('crypto');

/**
 * Content Rating Enforcer
 * Portable content rating standard with age restrictions
 */
class ContentRatingEnforcer {
  constructor() {
    this.ratings = {
      'SFW': { age: 0, label: 'Safe For Work', color: '#00ff00' },
      'NSFW': { age: 18, label: 'Not Safe For Work', color: '#ff9900' },
      '18+': { age: 18, label: 'Adults Only', color: '#ff0000' }
    };
    this.categories = ['violence', 'sexual', 'drugs', 'language', 'discrimination'];
  }

  // Validate persona content rating
  validateRating(persona) {
    const rating = persona.metadata?.content_rating;
    if (!rating) {
      return { valid: false, error: 'No content rating specified' };
    }
    
    if (!this.ratings[rating]) {
      return { valid: false, error: `Invalid rating: ${rating}` };
    }
    
    const ratingInfo = this.ratings[rating];
    const ageRestriction = persona.metadata?.age_restriction || 0;
    
    // Check age restriction consistency
    if (rating === '18+' && ageRestriction < 18) {
      return { valid: false, error: '18+ content requires age_restriction >= 18' };
    }
    
    // Check category labels
    const categories = persona.metadata?.content_categories || [];
    const invalidCategories = categories.filter(c => !this.categories.includes(c));
    if (invalidCategories.length > 0) {
      return { valid: false, error: `Invalid categories: ${invalidCategories.join(', ')}` };
    }
    
    return {
      valid: true,
      rating,
      age_required: ratingInfo.age,
      categories,
      label: ratingInfo.label
    };
  }

  // Check if user can access persona based on age
  canAccess(persona, userAge) {
    const validation = this.validateRating(persona);
    if (!validation.valid) return { allowed: false, reason: validation.error };
    
    const ageRequired = validation.age_required;
    if (userAge < ageRequired) {
      return { 
        allowed: false, 
        reason: `Age ${ageRequired}+ required, user is ${userAge}` 
      };
    }
    
    return { allowed: true };
  }

  // Filter personas by rating
  filterByRating(personas, maxRating = 'SFW') {
    const ratingLevels = ['SFW', 'NSFW', '18+'];
    const maxLevel = ratingLevels.indexOf(maxRating);
    
    return personas.filter(p => {
      const rating = p.metadata?.content_rating || 'SFW';
      return ratingLevels.indexOf(rating) <= maxLevel;
    });
  }

  // Generate content warning label
  generateWarning(persona) {
    const validation = this.validateRating(persona);
    if (!validation.valid) return null;
    
    const ratingInfo = this.ratings[validation.rating];
    let warning = `⚠️ ${ratingInfo.label} (${validation.rating})`;
    
    if (validation.categories.length > 0) {
      warning += ` - Contains: ${validation.categories.join(', ')}`;
    }
    
    return warning;
  }
}

module.exports = ContentRatingEnforcer;
