/**
 * CONSTRAINT EXTRACTOR
 * 
 * Purpose: Parse natural language constraints into structured data
 * 
 * WHY THIS IS CRITICAL:
 * Constraints power the entire test generation system. Without accurate
 * constraint extraction, we can't:
 * - Generate stress tests at boundary values
 * - Create performance killers (max size inputs)
 * - Validate solution complexity
 * - Detect integer overflow edge cases
 * 
 * Examples:
 *   "1 <= n <= 10^4" → { min: 1, max: 10000 }
 *   "array length at most 1000" → { max: 1000 }
 *   "-10^9 <= nums[i] <= 10^9" → { min: -1000000000, max: 1000000000 }
 */

const logger = require('../utils/logger');

class ConstraintExtractor {
  constructor() {
    // ========== REGEX PATTERNS ==========
    
    /**
     * Pattern 1: Standard range notation
     * Examples: "1 <= n <= 1000", "0 ≤ x ≤ 100"
     */
    this.rangePattern = /([0-9.e+-]+)\s*[<≤<=]+\s*([a-zA-Z._\[\]]+)\s*[<≤<=]+\s*([0-9.e+-]+)/g;
    
    /**
     * Pattern 2: Upper bound only
     * Examples: "n <= 1000", "length < 100"
     */
    this.maxOnlyPattern = /([a-zA-Z._\[\]]+)\s*[<≤<=]+\s*([0-9.e+-]+)/g;
    
    /**
     * Pattern 3: Lower bound only
     * Examples: "n >= 1", "1 <= n"
     */
    this.minOnlyPattern = /([0-9.e+-]+)\s*[<≤<=]+\s*([a-zA-Z._\[\]]+)/g;
    
    /**
     * Pattern 4: Scientific notation (text)
     * Examples: "10^4", "10^9", "2 × 10^5"
     */
    this.scientificTextPattern = /10\^(\d+)/g;
    
    /**
     * Pattern 5: Scientific notation (HTML)
     * Examples: "10<sup>4</sup>", "2 × 10<sup>9</sup>"
     */
    this.scientificHtmlPattern = /10<sup>(\d+)<\/sup>/g;
    
    /**
     * Pattern 6: Array notation
     * Examples: "nums[i]", "matrix[i][j]", "arr.length"
     */
    this.arrayPattern = /([a-zA-Z]+)(\[i\]|\[j\]|\.length)/g;
    
    /**
     * Variable name mappings (normalize different naming conventions)
     */
    this.variableNormalizer = {
      'n': 'array_length',
      'length': 'array_length',
      'size': 'array_length',
      'nums.length': 'array_length',
      'arr.length': 'array_length',
      'nums[i]': 'value_range',
      'arr[i]': 'value_range',
      'values[i]': 'value_range',
      'target': 'target_range',
      'k': 'k_value',
      'x': 'x_value',
      'nodes': 'node_count',
      'edges': 'edge_count'
    };
  }
  
  /**
   * Main extraction method
   * 
   * @param {string} constraintText - Raw constraint text (may include HTML)
   * @returns {Object} - Structured constraints
   */
  extract(constraintText) {
    if (!constraintText || typeof constraintText !== 'string') {
      logger.warn('Invalid constraint text provided');
      return {};
    }
    
    // Preprocess: Convert HTML entities and scientific notation
    let processed = this.preprocess(constraintText);
    
    // Extract constraints using multiple strategies
    const constraints = {};
    
    // Strategy 1: Range constraints (most common)
    this.extractRanges(processed, constraints);
    
    // Strategy 2: Single-bound constraints
    this.extractSingleBounds(processed, constraints);
    
    // Strategy 3: Implicit constraints from description
    this.extractImplicit(processed, constraints);
    
    // Post-process: Normalize variable names
    const normalized = this.normalize(constraints);
    
    logger.debug('Extracted constraints', { 
      raw: constraintText.substring(0, 100),
      extracted: normalized 
    });
    
    return normalized;
  }
  
  /**
   * Preprocess text: clean HTML, expand scientific notation
   */
  preprocess(text) {
    let processed = text;
    
    // Convert HTML sup tags to plain text: 10<sup>4</sup> → 10^4
    processed = processed.replace(this.scientificHtmlPattern, '10^$1');
    
    // Expand scientific notation: 10^4 → 10000
    processed = processed.replace(this.scientificTextPattern, (match, exponent) => {
      return Math.pow(10, parseInt(exponent)).toString();
    });
    
    // Normalize inequality symbols
    processed = processed.replace(/≤/g, '<=');
    processed = processed.replace(/≥/g, '>=');
    
    // Remove HTML tags
    processed = processed.replace(/<[^>]+>/g, '');
    
    // Normalize whitespace
    processed = processed.replace(/\s+/g, ' ').trim();
    
    return processed;
  }
  
  /**
   * Extract range constraints: "a <= x <= b"
   */
  extractRanges(text, constraints) {
    const matches = Array.from(text.matchAll(this.rangePattern));
    
    for (const match of matches) {
      const [, minVal, variable, maxVal] = match;
      
      const key = this.inferVariableName(variable);
      constraints[key] = {
        min: this.parseNumber(minVal),
        max: this.parseNumber(maxVal)
      };
    }
  }
  
  /**
   * Extract single-bound constraints
   */
  extractSingleBounds(text, constraints) {
    // Max bounds: "x <= 1000"
    const maxMatches = Array.from(text.matchAll(this.maxOnlyPattern));
    for (const match of matches) {
      const [, variable, maxVal] = match;
      const key = this.inferVariableName(variable);
      
      if (!constraints[key]) {
        constraints[key] = {};
      }
      constraints[key].max = this.parseNumber(maxVal);
    }
    
    // Min bounds: "1 <= x"
    const minMatches = Array.from(text.matchAll(this.minOnlyPattern));
    for (const match of minMatches) {
      const [, minVal, variable] = match;
      const key = this.inferVariableName(variable);
      
      if (!constraints[key]) {
        constraints[key] = {};
      }
      constraints[key].min = this.parseNumber(minVal);
    }
  }
  
  /**
   * Extract implicit constraints from keywords
   */
  extractImplicit(text, constraints) {
    const lowerText = text.toLowerCase();
    
    // Detect array constraints
    if (lowerText.includes('empty array') || lowerText.includes('array may be empty')) {
      if (!constraints.array_length) {
        constraints.array_length = {};
      }
      constraints.array_length.min = 0;
    }
    
    // Detect non-empty requirements
    if (lowerText.includes('non-empty') || lowerText.includes('at least one')) {
      if (!constraints.array_length) {
        constraints.array_length = {};
      }
      constraints.array_length.min = 1;
    }
    
    // Detect unique element requirements
    if (lowerText.includes('unique') || lowerText.includes('distinct') || 
        lowerText.includes('no duplicates')) {
      constraints.unique_elements = true;
    }
    
    // Detect sorted requirements
    if (lowerText.includes('sorted') || lowerText.includes('non-decreasing') ||
        lowerText.includes('ascending order')) {
      constraints.is_sorted = true;
    }
  }
  
  /**
   * Infer semantic variable name from problem context
   */
  inferVariableName(rawVariable) {
    // Check direct mapping first
    const normalized = this.variableNormalizer[rawVariable];
    if (normalized) return normalized;
    
    // Heuristics
    if (rawVariable.includes('length') || rawVariable === 'n') {
      return 'array_length';
    }
    
    if (rawVariable.includes('[i]') || rawVariable.includes('[j]')) {
      return 'value_range';
    }
    
    if (rawVariable.includes('node')) {
      return 'node_count';
    }
    
    if (rawVariable.includes('edge')) {
      return 'edge_count';
    }
    
    // Default: use raw variable name (cleaned)
    return rawVariable.toLowerCase().replace(/[^a-z0-9_]/g, '_');
  }
  
  /**
   * Parse number (handle scientific notation, negative numbers)
   */
  parseNumber(str) {
    // Handle scientific notation: "1e9" → 1000000000
    if (str.includes('e') || str.includes('E')) {
      return parseFloat(str);
    }
    
    // Handle regular numbers
    const num = parseFloat(str);
    
    // Validate
    if (isNaN(num)) {
      logger.warn('Failed to parse number', { input: str });
      return 0;
    }
    
    return num;
  }
  
  /**
   * Normalize constraint object (ensure consistency)
   */
  normalize(constraints) {
    const normalized = {};
    
    for (const [key, value] of Object.entries(constraints)) {
      // Ensure min/max are present (default to JavaScript safe integer range)
      if (typeof value === 'object' && value !== null) {
        normalized[key] = {
          min: value.min !== undefined ? value.min : Number.MIN_SAFE_INTEGER,
          max: value.max !== undefined ? value.max : Number.MAX_SAFE_INTEGER
        };
      } else {
        // Boolean or other type
        normalized[key] = value;
      }
    }
    
    return normalized;
  }
  
  /**
   * Validate extracted constraints (sanity checks)
   */
  validate(constraints) {
    const errors = [];
    
    for (const [key, value] of Object.entries(constraints)) {
      if (typeof value === 'object' && value.min !== undefined && value.max !== undefined) {
        // Check min <= max
        if (value.min > value.max) {
          errors.push(`Invalid range for ${key}: min (${value.min}) > max (${value.max})`);
        }
        
        // Check reasonable bounds
        if (Math.abs(value.min) > 1e15 || Math.abs(value.max) > 1e15) {
          errors.push(`Suspiciously large values for ${key}: [${value.min}, ${value.max}]`);
        }
      }
    }
    
    if (errors.length > 0) {
      logger.warn('Constraint validation warnings', { errors });
    }
    
    return errors.length === 0;
  }
}

// ============================================================================
// EXAMPLES & TESTS (for documentation)
// ============================================================================

/**
 * Example 1: Two Sum
 * Input: "2 <= nums.length <= 10^4, -10^9 <= nums[i] <= 10^9, -10^9 <= target <= 10^9"
 * 
 * Output:
 * {
 *   array_length: { min: 2, max: 10000 },
 *   value_range: { min: -1000000000, max: 1000000000 },
 *   target_range: { min: -1000000000, max: 1000000000 }
 * }
 */

/**
 * Example 2: Binary Search
 * Input: "1 <= nums.length <= 10000, nums is sorted in ascending order"
 * 
 * Output:
 * {
 *   array_length: { min: 1, max: 10000 },
 *   is_sorted: true
 * }
 */

/**
 * Example 3: Graph Problem
 * Input: "1 <= n <= 1000, 0 <= edges <= n*(n-1)/2, graph is connected"
 * 
 * Output:
 * {
 *   node_count: { min: 1, max: 1000 },
 *   edge_count: { min: 0, max: 500000 }
 * }
 */

module.exports = ConstraintExtractor;
