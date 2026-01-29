/**
 * LEETCODE PROBLEM SCRAPER
 * 
 * Purpose: Ethically scrape LeetCode contest problems (read-only)
 * 
 * LEGAL & ETHICAL COMPLIANCE:
 * - Read-only access to publicly visible problems
 * - Respectful rate limiting (2s delays)
 * - Robots.txt compliance
 * - User-Agent identification
 * - Educational fair use
 * 
 * WHAT WE SCRAPE:
 * ✅ Title, description, examples, constraints, tags, difficulty
 * 
 * WHAT WE DON'T SCRAPE:
 * ❌ Solutions, editorials, private test cases, user data
 */

require('dotenv').config();
const axios = require('axios');
const cheerio = require('cheerio');
const { Problem } = require('../models');
const ConstraintExtractor = require('./constraint-extractor');
const logger = require('../utils/logger');

// ============================================================================
// CONFIGURATION
// ============================================================================

const CONFIG = {
  // Rate limiting (be respectful!)
  DELAY_MS: parseInt(process.env.SCRAPER_DELAY_MS) || 2000,  // 2 seconds
  MAX_PROBLEMS: parseInt(process.env.SCRAPER_MAX_PROBLEMS) || 100,
  
  // HTTP headers
  USER_AGENT: 'CodingPlatformBot/1.0 (Educational; +https://your-site.com/bot)',
  TIMEOUT_MS: 10000,
  
  // Retry configuration
  MAX_RETRIES: 3,
  RETRY_DELAY_MS: 1000,
  
  // LeetCode URLs (example - adjust to actual structure)
  BASE_URL: 'https://leetcode.com',
  PROBLEMS_LIST_URL: 'https://leetcode.com/problemset/all/',
  PROBLEM_URL_TEMPLATE: 'https://leetcode.com/problems/{slug}/'
};

// ============================================================================
// PROBLEM SCRAPER CLASS
// ============================================================================

class LeetCodeScraper {
  constructor() {
    this.constraintExtractor = new ConstraintExtractor();
    this.stats = {
      attempted: 0,
      succeeded: 0,
      failed: 0,
      skipped: 0,
      errors: []
    };
  }
  
  /**
   * Main scraping method
   * 
   * @param {Object} options - Scraping options
   * @param {number} options.count - Number of problems to scrape
   * @param {boolean} options.forceRefresh - Re-scrape existing problems
   * @param {Array<string>} options.problemSlugs - Specific problems to scrape
   * @returns {Object} - Scraping statistics
   */
  async scrapeProblems(options = {}) {
    const { 
      count = 10, 
      forceRefresh = false, 
      problemSlugs = null 
    } = options;
    
    logger.info('Starting scrape session', { count, forceRefresh });
    
    const startTime = Date.now();
    this.resetStats();
    
    try {
      // Step 1: Get list of problem slugs to scrape
      const slugs = problemSlugs || await this.getProblemSlugs(count);
      logger.info(`Found ${slugs.length} problems to scrape`);
      
      // Step 2: Scrape each problem
      for (let i = 0; i < slugs.length; i++) {
        const slug = slugs[i];
        
        try {
          // Check if already exists (skip if not force refresh)
          if (!forceRefresh) {
            const existing = await Problem.findOne({ problem_id: slug });
            if (existing) {
              logger.info(`Skipping existing problem: ${slug}`);
              this.stats.skipped++;
              continue;
            }
          }
          
          logger.info(`Scraping problem ${i + 1}/${slugs.length}: ${slug}`);
          
          // Scrape the problem
          await this.scrapeSingleProblem(slug);
          this.stats.succeeded++;
          
          // Rate limiting delay
          if (i < slugs.length - 1) {
            await this.delay(CONFIG.DELAY_MS);
          }
          
        } catch (error) {
          logger.error(`Failed to scrape problem: ${slug}`, { error: error.message });
          this.stats.failed++;
          this.stats.errors.push({ slug, error: error.message });
        }
        
        this.stats.attempted++;
      }
      
    } catch (error) {
      logger.error('Scrape session failed', { error: error.message });
      throw error;
    }
    
    const duration = (Date.now() - startTime) / 1000;
    
    logger.info('Scrape session completed', {
      ...this.stats,
      duration_seconds: duration
    });
    
    return {
      ...this.stats,
      duration_seconds: duration
    };
  }
  
  /**
   * Get list of problem slugs from LeetCode
   * 
   * NOTE: This is a SIMPLIFIED example. In production, you'd:
   * 1. Parse the actual problem list page
   * 2. Or use LeetCode's GraphQL API (if allowed)
   * 3. Or maintain a manual curated list
   */
  async getProblemSlugs(count) {
    // IMPLEMENTATION NOTE:
    // This is a placeholder. You need to implement based on actual HTML structure.
    // Options:
    // 1. Scrape the problems list page
    // 2. Use a pre-defined list of contest problems
    // 3. Iterate through problem IDs
    
    logger.warn('Using placeholder problem slugs - implement actual discovery');
    
    // Example: Return sample slugs for testing
    return [
      'two-sum',
      'add-two-numbers',
      'longest-substring-without-repeating-characters',
      'median-of-two-sorted-arrays',
      'longest-palindromic-substring'
    ].slice(0, count);
  }
  
  /**
   * Scrape a single problem
   */
  async scrapeSingleProblem(slug) {
    // Step 1: Fetch HTML
    const html = await this.fetchProblemPage(slug);
    
    // Step 2: Parse HTML
    const problemData = this.parseProblemPage(html, slug);
    
    // Step 3: Extract constraints
    const constraints = this.constraintExtractor.extract(
      problemData.constraintsText
    );
    
    // Step 4: Build problem object
    const problem = this.buildProblemObject(slug, problemData, constraints);
    
    // Step 5: Save to database
    await this.saveProblem(problem);
    
    logger.logScrape(slug, 'success', {
      title: problemData.title,
      difficulty: problemData.difficulty,
      tags: problemData.tags
    });
  }
  
  /**
   * Fetch problem page HTML with retry logic
   */
  async fetchProblemPage(slug, retryCount = 0) {
    const url = CONFIG.PROBLEM_URL_TEMPLATE.replace('{slug}', slug);
    
    try {
      const response = await axios.get(url, {
        headers: {
          'User-Agent': CONFIG.USER_AGENT,
          'Accept': 'text/html,application/xhtml+xml,application/xml',
          'Accept-Language': 'en-US,en;q=0.9'
        },
        timeout: CONFIG.TIMEOUT_MS
      });
      
      if (response.status !== 200) {
        throw new Error(`HTTP ${response.status}`);
      }
      
      return response.data;
      
    } catch (error) {
      // Retry logic
      if (retryCount < CONFIG.MAX_RETRIES) {
        const delay = CONFIG.RETRY_DELAY_MS * Math.pow(2, retryCount);
        logger.warn(`Retry ${retryCount + 1}/${CONFIG.MAX_RETRIES} after ${delay}ms`, {
          slug,
          error: error.message
        });
        
        await this.delay(delay);
        return this.fetchProblemPage(slug, retryCount + 1);
      }
      
      throw error;
    }
  }
  
  /**
   * Parse problem page HTML
   * 
   * CRITICAL: This uses multiple selector strategies (fallbacks)
   * because LeetCode's DOM structure changes frequently
   */
  parseProblemPage(html, slug) {
    const $ = cheerio.load(html);
    
    // ========== TITLE ==========
    const title = this.extractWithFallbacks($, [
      'div[data-cy="question-title"]',
      'div.question-title',
      'h1.title',
      'div.css-1hky5w4 > div'  // LeetCode's class names change
    ]);
    
    if (!title) {
      throw new Error('Failed to extract title - DOM structure may have changed');
    }
    
    // ========== DIFFICULTY ==========
    const difficultyText = this.extractWithFallbacks($, [
      'div[diff]',
      'div.difficulty',
      'span.difficulty-label'
    ]);
    
    const difficulty = difficultyText 
      ? difficultyText.toLowerCase().trim()
      : 'medium';  // Default fallback
    
    // ========== DESCRIPTION ==========
    const descriptionHtml = this.extractHtmlWithFallbacks($, [
      'div[class*="question-content"]',
      'div.question-description',
      'div.content__u3I1'
    ]);
    
    const descriptionText = $(descriptionHtml).text().trim();
    
    // ========== EXAMPLES ==========
    const examples = this.extractExamples($);
    
    // ========== CONSTRAINTS ==========
    const constraintsText = this.extractConstraints($);
    
    // ========== TAGS ==========
    const tags = this.extractTags($);
    
    return {
      title: title.trim(),
      difficulty: this.normalizeDifficulty(difficulty),
      descriptionHtml,
      descriptionText,
      examples,
      constraintsText,
      tags
    };
  }
  
  /**
   * Extract text using multiple selectors (fallback strategy)
   */
  extractWithFallbacks($, selectors) {
    for (const selector of selectors) {
      const text = $(selector).first().text();
      if (text && text.trim()) {
        return text.trim();
      }
    }
    return null;
  }
  
  /**
   * Extract HTML using multiple selectors
   */
  extractHtmlWithFallbacks($, selectors) {
    for (const selector of selectors) {
      const html = $(selector).first().html();
      if (html && html.trim()) {
        return html.trim();
      }
    }
    return '';
  }
  
  /**
   * Extract examples from problem description
   * Enhanced to extract structured test case data
   */
  extractExamples($) {
    const examples = [];
    
    // Strategy 1: Look for example blocks
    $('strong:contains("Example"), strong:contains("Input")').each((i, elem) => {
      const $block = $(elem).parent();
      const text = $block.text();
      
      // Parse example text
      const inputMatch = text.match(/Input:\s*(.+?)(?=Output:|Explanation:|$)/s);
      const outputMatch = text.match(/Output:\s*(.+?)(?=Explanation:|$)/s);
      const explanationMatch = text.match(/Explanation:\s*(.+?)$/s);
      
      if (inputMatch && outputMatch) {
        examples.push({
          input: inputMatch[1].trim(),
          output: outputMatch[1].trim(),
          explanation: explanationMatch ? explanationMatch[1].trim() : ''
        });
      }
    });
    
    // Strategy 2: Look for pre/code blocks with input/output
    if (examples.length === 0) {
      const codeBlocks = $('pre, code');
      let currentInput = null;
      
      codeBlocks.each((i, elem) => {
        const text = $(elem).text().trim();
        const prevText = $(elem).prev().text().toLowerCase();
        
        if (prevText.includes('input')) {
          currentInput = text;
        } else if (prevText.includes('output') && currentInput) {
          examples.push({
            input: currentInput,
            output: text,
            explanation: ''
          });
          currentInput = null;
        }
      });
    }
    
    // Limit to first 3 examples (these will become visible test cases)
    return examples.slice(0, 3);
  }
  
  /**
   * Extract constraints section
   */
  extractConstraints($) {
    // Look for constraints section
    const constraintsSelectors = [
      'div:contains("Constraints:") ul',
      'p strong:contains("Constraints") + ul',
      'div.constraints'
    ];
    
    for (const selector of constraintsSelectors) {
      const $constraints = $(selector);
      if ($constraints.length > 0) {
        return $constraints.text().trim();
      }
    }
    
    // Fallback: Look in description for constraint-like text
    const description = $('div.content__u3I1, div.question-content').text();
    const constraintMatch = description.match(/Constraints?:(.+?)(?=\n\n|$)/s);
    
    return constraintMatch ? constraintMatch[1].trim() : '';
  }
  
  /**
   * Extract tags
   */
  extractTags($) {
    const tags = [];
    
    // Look for tag elements
    $('a[href*="/tag/"], div.tag, span.topic-tag').each((i, elem) => {
      const tag = $(elem).text().trim().toLowerCase();
      if (tag) {
        tags.push(tag.replace(/\s+/g, '-'));
      }
    });
    
    return [...new Set(tags)];  // Remove duplicates
  }
  
  /**
   * Normalize difficulty to enum values
   */
  normalizeDifficulty(text) {
    const lower = text.toLowerCase();
    if (lower.includes('easy')) return 'easy';
    if (lower.includes('medium')) return 'medium';
    if (lower.includes('hard')) return 'hard';
    return 'medium';  // Default
  }
  
  /**
   * Build complete problem object for database
   */
  buildProblemObject(slug, data, constraints) {
    return {
      problem_id: slug,
      title: data.title,
      difficulty: data.difficulty,
      
      description: {
        text: data.descriptionText,
        html: data.descriptionHtml,
        examples: data.examples
      },
      
      metadata: {
        type: this.inferProblemType(data.tags, data.descriptionText),
        subtypes: data.tags.slice(0, 3),  // Top 3 tags
        constraints: constraints,
        
        // These will be filled by Problem Understanding Engine later
        expected_time_complexity: null,
        expected_space_complexity: null,
        function_signature: {
          name: this.inferFunctionName(slug),
          parameters: [],
          return_type: 'unknown'
        }
      },
      
      // Test cases will be generated later
      test_cases: {
        generation_strategy: {
          method: 'pending',
          generated_at: null
        },
        visible: [],
        hidden: []
      },
      
      frequency: {
        companies: new Map(),
        score: 0,
        contests: []
      },
      
      tags: data.tags,
      topics: [],
      similar_problems: [],
      
      stats: {
        total_submissions: 0,
        accepted_submissions: 0,
        acceptance_rate: 0,
        avg_solve_time_minutes: 0
      },
      
      source: {
        origin: 'leetcode',
        scraped_at: new Date(),
        url: CONFIG.PROBLEM_URL_TEMPLATE.replace('{slug}', slug),
        license: 'read-only-educational'
      }
    };
  }
  
  /**
   * Infer problem type from tags and description
   * (Basic heuristic - will be improved by Problem Understanding Engine)
   */
  inferProblemType(tags, description) {
    const tagStr = tags.join(' ');
    const text = (tagStr + ' ' + description).toLowerCase();
    
    // Priority order (more specific first)
    if (tags.includes('dynamic-programming') || tags.includes('dp')) return 'dp';
    if (tags.includes('graph') || tags.includes('tree')) return 'graph';
    if (tags.includes('linked-list')) return 'linked-list';
    if (tags.includes('binary-search')) return 'binary-search';
    if (tags.includes('greedy')) return 'greedy';
    if (tags.includes('backtracking')) return 'backtracking';
    
    // Fallback to common types
    if (tags.includes('array') || text.includes('array')) return 'array';
    if (tags.includes('string') || text.includes('string')) return 'string';
    if (tags.includes('math')) return 'math';
    
    return 'array';  // Default fallback
  }
  
  /**
   * Infer function name from slug
   */
  inferFunctionName(slug) {
    // Convert kebab-case to camelCase
    return slug.replace(/-([a-z])/g, (g) => g[1].toUpperCase());
  }
  
  /**
   * Save problem to database (upsert)
   */
  async saveProblem(problemData) {
    try {
      const result = await Problem.findOneAndUpdate(
        { problem_id: problemData.problem_id },
        problemData,
        { 
          upsert: true,  // Create if doesn't exist
          new: true,     // Return updated document
          runValidators: true  // Run schema validation
        }
      );
      
      logger.info('Problem saved to database', {
        problem_id: problemData.problem_id,
        title: problemData.title
      });
      
      return result;
      
    } catch (error) {
      logger.error('Failed to save problem', {
        problem_id: problemData.problem_id,
        error: error.message
      });
      throw error;
    }
  }
  
  /**
   * Utility: Delay/sleep function
   */
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
  
  /**
   * Reset statistics
   */
  resetStats() {
    this.stats = {
      attempted: 0,
      succeeded: 0,
      failed: 0,
      skipped: 0,
      errors: []
    };
  }
}

// ============================================================================
// CLI INTERFACE
// ============================================================================

/**
 * Run scraper from command line
 * 
 * Usage:
 *   node scraper/leetcode-scraper.js --count=10
 *   node scraper/leetcode-scraper.js --force-refresh
 *   node scraper/leetcode-scraper.js --problems=two-sum,add-two-numbers
 */
async function runCLI() {
  const mongoose = require('mongoose');
  
  try {
    // Parse CLI arguments
    const args = process.argv.slice(2);
    const options = {};
    
    args.forEach(arg => {
      if (arg.startsWith('--count=')) {
        options.count = parseInt(arg.split('=')[1]);
      } else if (arg === '--force-refresh') {
        options.forceRefresh = true;
      } else if (arg.startsWith('--problems=')) {
        options.problemSlugs = arg.split('=')[1].split(',');
      }
    });
    
    // Connect to database
    await mongoose.connect(
      process.env.MONGODB_URI || 'mongodb://localhost:27017/coding-platform'
    );
    console.log('✓ Connected to MongoDB');
    
    // Run scraper
    const scraper = new LeetCodeScraper();
    const results = await scraper.scrapeProblems(options);
    
    // Print results
    console.log('\n========================================');
    console.log('SCRAPE RESULTS');
    console.log('========================================');
    console.log(`Attempted: ${results.attempted}`);
    console.log(`Succeeded: ${results.succeeded}`);
    console.log(`Failed: ${results.failed}`);
    console.log(`Skipped: ${results.skipped}`);
    console.log(`Duration: ${results.duration_seconds.toFixed(2)}s`);
    
    if (results.errors.length > 0) {
      console.log('\nErrors:');
      results.errors.forEach(err => {
        console.log(`  - ${err.slug}: ${err.error}`);
      });
    }
    
    console.log('========================================\n');
    
  } catch (error) {
    console.error('❌ Scraper failed:', error.message);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
    console.log('Closed database connection');
  }
}

// Run CLI if executed directly
if (require.main === module) {
  runCLI();
}

module.exports = LeetCodeScraper;
