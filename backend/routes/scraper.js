/**
 * SCRAPER API ROUTES
 * 
 * Endpoints for scraping LeetCode problems and auto-generating test cases
 */

const express = require('express');
const router = express.Router();
const LeetCodeScraper = require('../scraper/leetcode-scraper');
const TestGenerator = require('../test-intelligence/test-generator');
const RulesEngine = require('../test-intelligence/rules-engine');
const ComprehensiveTestGenerator = require('../test-intelligence/comprehensive-test-generator');
const { Problem } = require('../models');
const { authenticate, authorizeAdmin } = require('../middleware/auth');
const logger = require('../utils/logger');

// ============================================================================
// SCRAPE & GENERATE PIPELINE
// ============================================================================

/**
 * POST /api/scraper/scrape-and-generate
 * 
 * Complete pipeline: Scrape problem → Generate test cases → Save to DB
 * 
 * Admin only endpoint
 */
router.post('/scrape-and-generate', authenticate, authorizeAdmin, async (req, res) => {
  try {
    const { 
      problemSlugs,  // Array of problem slugs to scrape
      count = 5,     // Number of problems if no slugs specified
      forceRefresh = false  // Re-scrape existing problems
    } = req.body;

    logger.info('[Scraper API] Starting scrape-and-generate pipeline', {
      problemSlugs,
      count,
      forceRefresh,
      admin: req.user.user_id
    });

    const results = {
      total: 0,
      succeeded: [],
      failed: [],
      skipped: [],
      errors: []
    };

    // Step 1: Scrape problems
    const scraper = new LeetCodeScraper();
    const scrapeResults = await scraper.scrapeProblems({
      count,
      forceRefresh,
      problemSlugs
    });

    logger.info('[Scraper API] Scraping completed', scrapeResults);

    // Step 2: Generate comprehensive test cases (1200+) for each scraped problem
    const comprehensiveGenerator = new ComprehensiveTestGenerator();

    // Get all problems that need test generation
    const problemsToProcess = await Problem.find({
      $or: [
        { 'test_cases.visible': { $size: 0 } },  // No visible tests
        { 'test_cases.hidden': { $size: 0 } },   // No hidden tests
        ...(forceRefresh ? [{ problem_id: { $exists: true } }] : [])
      ]
    }).limit(count);

    for (const problem of problemsToProcess) {
      try {
        logger.info(`[Scraper API] Generating comprehensive tests for: ${problem.problem_id}`);

        // Generate comprehensive test suite (1200+ tests)
        const testSuite = await comprehensiveGenerator.generateComprehensiveTestSuite(problem);

        const totalTests = testSuite.stats.total_count;
        logger.info(`[Scraper API] Generated ${totalTests} tests for ${problem.problem_id}`);

        // Update problem with comprehensive test cases
        problem.test_cases = {
          generation_strategy: {
            method: 'comprehensive',
            rules_applied: testSuite.generation_strategy.rules_applied,
            llm_model: null,
            generated_at: new Date(),
            total_generated: totalTests
          },
          visible: testSuite.visible,
          hidden: testSuite.hidden,
          edge_cases: testSuite.edge_cases,
          performance_tests: testSuite.performance_tests,
          stats: testSuite.stats
        };

        await problem.save();

        results.succeeded.push({
          problem_id: problem.problem_id,
          title: problem.title,
          visible_tests: testSuite.visible.length,
          hidden_tests: testSuite.hidden.length,
          edge_cases: testSuite.edge_cases.length,
          performance_tests: testSuite.performance_tests.length,
          total_tests: totalTests
        });

        logger.info(`[Scraper API] Tests saved successfully for: ${problem.problem_id}`);

      } catch (error) {
        logger.error(`[Scraper API] Failed to generate tests for: ${problem.problem_id}`, {
          error: error.message
        });

        results.failed.push({
          problem_id: problem.problem_id,
          error: error.message
        });
      }
    }

    results.total = results.succeeded.length + results.failed.length + results.skipped.length;

    logger.info('[Scraper API] Pipeline completed', {
      total: results.total,
      succeeded: results.succeeded.length,
      failed: results.failed.length
    });

    res.json({
      success: true,
      message: `Scraping and test generation completed`,
      results
    });

  } catch (error) {
    logger.error('[Scraper API] Pipeline failed', { error: error.message });
    res.status(500).json({
      success: false,
      message: 'Scraping pipeline failed',
      error: error.message
    });
  }
});

/**
 * POST /api/scraper/generate-tests/:problemId
 * 
 * Generate test cases for a single existing problem
 * 
 * Admin only endpoint
 */
router.post('/generate-tests/:problemId', authenticate, authorizeAdmin, async (req, res) => {
  try {
    const { problemId } = req.params;
    const { regenerate = false } = req.body;

    logger.info(`[Scraper API] Generating tests for problem: ${problemId}`);

    // Find the problem
    const problem = await Problem.findOne({ problem_id: problemId });
    if (!problem) {
      return res.status(404).json({
        success: false,
        message: 'Problem not found'
      });
    }

    // Check if tests already exist
    if (!regenerate && problem.test_cases.visible.length > 0 && problem.test_cases.hidden.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Test cases already exist. Use regenerate=true to overwrite.'
      });
    }

    // Generate comprehensive test suite (1200+ tests)
    const comprehensiveGenerator = new ComprehensiveTestGenerator();
    const testSuite = await comprehensiveGenerator.generateComprehensiveTestSuite(problem);

    const totalTests = testSuite.stats.total_count;

    // Update problem
    problem.test_cases = {
      generation_strategy: {
        method: 'comprehensive',
        rules_applied: testSuite.generation_strategy.rules_applied,
        llm_model: null,
        generated_at: new Date(),
        total_generated: totalTests
      },
      visible: testSuite.visible,
      hidden: testSuite.hidden,
      edge_cases: testSuite.edge_cases,
      performance_tests: testSuite.performance_tests,
      stats: testSuite.stats
    };

    await problem.save();

    logger.info(`[Scraper API] Tests generated for: ${problemId}`, {
      visible: testSuite.visible.length,
      hidden: testSuite.hidden.length,
      edge_cases: testSuite.edge_cases.length,
      performance: testSuite.performance_tests.length,
      total: totalTests
    });

    res.json({
      success: true,
      message: 'Test cases generated successfully',
      problem: {
        problem_id: problem.problem_id,
        title: problem.title,
        test_counts: {
          visible: testSuite.visible.length,
          hidden: testSuite.hidden.length,
          edge_cases: testSuite.edge_cases.length,
          performance_tests: testSuite.performance_tests.length,
          total: totalTests
        }
      }
    });

  } catch (error) {
    logger.error('[Scraper API] Test generation failed', { error: error.message });
    res.status(500).json({
      success: false,
      message: 'Test generation failed',
      error: error.message
    });
  }
});

/**
 * GET /api/scraper/status
 * 
 * Get scraping and test generation status
 */
router.get('/status', authenticate, authorizeAdmin, async (req, res) => {
  try {
    const totalProblems = await Problem.countDocuments();
    const problemsWithTests = await Problem.countDocuments({
      'test_cases.visible.0': { $exists: true },
      'test_cases.hidden.0': { $exists: true }
    });
    const problemsNeedingTests = totalProblems - problemsWithTests;

    const visibleTestCounts = await Problem.aggregate([
      { $match: { 'test_cases.visible.0': { $exists: true } } },
      { $project: { count: { $size: '$test_cases.visible' } } },
      { $group: { _id: null, avg: { $avg: '$count' }, min: { $min: '$count' }, max: { $max: '$count' } } }
    ]);

    const hiddenTestCounts = await Problem.aggregate([
      { $match: { 'test_cases.hidden.0': { $exists: true } } },
      { $project: { count: { $size: '$test_cases.hidden' } } },
      { $group: { _id: null, avg: { $avg: '$count' }, min: { $min: '$count' }, max: { $max: '$count' } } }
    ]);

    res.json({
      success: true,
      status: {
        total_problems: totalProblems,
        problems_with_tests: problemsWithTests,
        problems_needing_tests: problemsNeedingTests,
        completion_rate: totalProblems > 0 ? ((problemsWithTests / totalProblems) * 100).toFixed(2) + '%' : '0%',
        test_statistics: {
          visible: visibleTestCounts[0] || { avg: 0, min: 0, max: 0 },
          hidden: hiddenTestCounts[0] || { avg: 0, min: 0, max: 0 }
        }
      }
    });

  } catch (error) {
    logger.error('[Scraper API] Status check failed', { error: error.message });
    res.status(500).json({
      success: false,
      message: 'Failed to get status',
      error: error.message
    });
  }
});

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Parse test input from string to appropriate format
 */
function parseTestInput(inputStr, problem) {
  try {
    // Remove common prefixes
    let cleaned = inputStr.replace(/^(Input:\s*)?/, '').trim();
    
    // Try to parse as JSON-like format
    // Example: "nums = [1,2,3], target = 5" or "[1,2,3]"
    
    // Check if it's a simple array
    if (cleaned.startsWith('[') && cleaned.endsWith(']')) {
      return JSON.parse(cleaned);
    }
    
    // Check if it's key-value pairs
    if (cleaned.includes('=')) {
      const params = {};
      const pairs = cleaned.split(',').map(s => s.trim());
      
      for (const pair of pairs) {
        const [key, value] = pair.split('=').map(s => s.trim());
        try {
          params[key] = JSON.parse(value);
        } catch {
          params[key] = value;
        }
      }
      
      return params;
    }
    
    // Try direct JSON parse
    try {
      return JSON.parse(cleaned);
    } catch {
      // Return as string if all else fails
      return cleaned;
    }
    
  } catch (error) {
    logger.warn('[Scraper API] Failed to parse test input', { inputStr, error: error.message });
    return inputStr;  // Fallback to original string
  }
}

/**
 * Parse test output from string to appropriate format
 */
function parseTestOutput(outputStr, problem) {
  try {
    let cleaned = outputStr.replace(/^(Output:\s*)?/, '').trim();
    
    // Try JSON parse
    try {
      return JSON.parse(cleaned);
    } catch {
      // Special case: numbers
      const num = Number(cleaned);
      if (!isNaN(num)) {
        return num;
      }
      
      // Special case: booleans
      if (cleaned.toLowerCase() === 'true') return true;
      if (cleaned.toLowerCase() === 'false') return false;
      if (cleaned.toLowerCase() === 'null') return null;
      
      // Return as string
      return cleaned;
    }
    
  } catch (error) {
    logger.warn('[Scraper API] Failed to parse test output', { outputStr, error: error.message });
    return outputStr;
  }
}

module.exports = router;
