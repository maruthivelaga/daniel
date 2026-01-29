/**
 * Submissions API Routes
 * POST /api/submissions - Submit code for judging
 * POST /api/test - Test code against sample cases
 * GET /api/submissions/:id - Get submission result
 * GET /api/submissions/user/:userId - Get user's submissions
 */

const express = require('express');
const router = express.Router();
const { Submission, Problem } = require('../models');
const { authenticate, optionalAuth } = require('../middleware/auth');
const { submissionLimiter, testLimiter } = require('../middleware/rateLimiter');
const judgeService = require('../judge');
const logger = require('../utils/logger');
const Joi = require('joi');

/**
 * Validation schemas
 */
const submitCodeSchema = Joi.object({
  problemId: Joi.string().required(),
  code: Joi.string().min(1).max(50000).required(),
  language: Joi.string().valid('python', 'java', 'cpp').required(),
});

const testCodeSchema = Joi.object({
  problemId: Joi.string().required(),
  code: Joi.string().min(1).max(50000).required(),
  language: Joi.string().valid('python', 'java', 'cpp').required(),
});

/**
 * POST /api/submissions/run
 * Run code against VISIBLE test cases only (like LeetCode's "Run Code")
 * Does NOT save to database - for testing only
 */
router.post('/run', authenticate, testLimiter, async (req, res) => {
  try {
    // Validate input
    const { error, value } = testCodeSchema.validate(req.body);
    
    if (error) {
      return res.status(400).json({
        success: false,
        error: 'Validation Error',
        message: error.details[0].message,
      });
    }
    
    const { problemId, code, language } = value;
    const userId = req.user.userId;
    
    logger.info('[Run Code] Running visible tests only', { userId, problemId, language });
    
    // Get problem with visible test cases
    const problem = await Problem.findOne({ problem_id: problemId });
    
    if (!problem) {
      return res.status(404).json({
        success: false,
        error: 'Not Found',
        message: 'Problem not found',
      });
    }
    
    if (!problem.test_cases || !problem.test_cases.visible || problem.test_cases.visible.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No Test Cases',
        message: 'This problem has no visible test cases configured',
      });
    }
    
    // Run code against only visible test cases
    const result = await judgeService.runVisibleTests({
      problem,
      code,
      language,
      userId
    });
    
    logger.info('[Run Code] Execution completed', {
      userId,
      problemId,
      passed: result.passed_count,
      total: result.total_count
    });
    
    // Return detailed results for each visible test
    res.json({
      success: true,
      results: result.test_results,  // Array of test results with input/output/expected
      summary: {
        passed: result.passed_count,
        failed: result.failed_count,
        total: result.total_count,
        all_passed: result.passed_count === result.total_count
      },
      execution: {
        total_time_ms: result.total_time_ms,
        memory_kb: result.memory_kb
      }
    });
    
  } catch (error) {
    logger.error('[Run Code] Execution failed:', error);
    res.status(500).json({
      success: false,
      error: 'Execution Error',
      message: error.message || 'Failed to run code',
    });
  }
});

/**
 * POST /api/submissions
 * Submit code for full judging (ALL test cases - visible + hidden)
 * This mimics LeetCode's submit behavior
 */
router.post('/', authenticate, submissionLimiter, async (req, res) => {
  try {
    // Validate input
    const { error, value } = submitCodeSchema.validate(req.body);
    
    if (error) {
      return res.status(400).json({
        success: false,
        error: 'Validation Error',
        message: error.details[0].message,
      });
    }
    
    const { problemId, code, language } = value;
    const userId = req.user.userId;
    
    logger.info('[Submit] Submission received', { userId, problemId, language });
    
    // Get problem to check test cases
    const problem = await Problem.findOne({ problem_id: problemId });
    
    if (!problem) {
      return res.status(404).json({
        success: false,
        error: 'Not Found',
        message: 'Problem not found',
      });
    }
    
    // Judge the submission with ALL test cases (visible + hidden)
    const result = await judgeService.judgeSubmission({
      problem_id: problemId,
      user_id: userId,
      code,
      language,
    });
    
    // Format response: detailed for visible, summary for hidden (LeetCode style)
    const visibleCount = problem.test_cases?.visible?.length || 0;
    const hiddenCount = problem.test_cases?.hidden?.length || 0;
    
    logger.info('[Submit] Judging completed', {
      userId,
      problemId,
      verdict: result.verdict,
      passed: result.passed_tests,
      total: result.total_tests
    });
    
    // Return result with LeetCode-style formatting
    res.json({
      success: true,
      submission_id: result.submission_id,
      verdict: {
        code: result.verdict,
        name: result.verdict_name,
        message: result.verdict_message
      },
      results: {
        // Show details for visible tests
        visible_tests: (result.test_results || []).slice(0, visibleCount).map((test, idx) => ({
          test_number: idx + 1,
          input: problem.test_cases.visible[idx]?.input,
          expected: problem.test_cases.visible[idx]?.output,
          actual: test.output,
          passed: test.passed,
          time_ms: test.time_ms,
          verdict: test.verdict
        })),
        // Only show summary for hidden tests
        hidden_tests_summary: {
          total: hiddenCount,
          passed: Math.max(0, (result.passed_tests || 0) - visibleCount),
          failed: Math.max(0, hiddenCount - Math.max(0, (result.passed_tests || 0) - visibleCount))
        }
      },
      stats: {
        passed_tests: result.passed_tests || 0,
        total_tests: result.total_tests || 0,
        execution_time_ms: result.execution_time_ms || 0,
        accepted: result.verdict === 'AC'
      }
    });
    
  } catch (error) {
    logger.error('[Submit] Submission error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: 'Failed to process submission',
    });
  }
});

/**
 * POST /api/test
 * Test code against sample test cases only
 */
router.post('/test', authenticate, testLimiter, async (req, res) => {
  try {
    // Validate input
    const { error, value } = testCodeSchema.validate(req.body);
    
    if (error) {
      return res.status(400).json({
        error: 'Validation Error',
        message: error.details[0].message,
      });
    }
    
    const { problemId, code, language } = value;
    
    logger.info('Test code request', { problemId, language });
    
    // Test code against samples
    const result = await judgeService.testCode(problemId, code, language);
    
    res.json(result);
    
  } catch (error) {
    logger.error('Test code error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: error.message || 'Failed to test code',
    });
  }
});

/**
 * GET /api/submissions/:id
 * Get submission details
 */
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const { id } = req.params;
    
    const submission = await Submission.findOne({ submission_id: id })
      .select('-code') // Don't send code by default
      .lean();
    
    if (!submission) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Submission not found',
      });
    }
    
    // Check if user owns this submission
    if (req.user && req.user.userId === submission.user_id) {
      // Owner can see code and full details
      const fullSubmission = await Submission.findOne({ submission_id: id }).lean();
      return res.json(fullSubmission);
    }
    
    // Public view (no code, no hidden test details)
    res.json(submission);
    
  } catch (error) {
    logger.error('Error fetching submission:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to fetch submission',
    });
  }
});

/**
 * GET /api/submissions/user/:userId
 * Get user's submission history
 */
router.get('/user/:userId', optionalAuth, async (req, res) => {
  try {
    const { userId } = req.params;
    const {
      page = 1,
      limit = 20,
      problemId,
      verdict,
    } = req.query;
    
    // Build query
    const query = { user_id: userId };
    
    if (problemId) {
      query.problem_id = problemId;
    }
    
    if (verdict) {
      query.verdict = verdict;
    }
    
    // Execute query
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const [submissions, total] = await Promise.all([
      Submission.find(query)
        .select('-code -test_results')
        .sort({ submitted_at: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      Submission.countDocuments(query),
    ]);
    
    res.json({
      submissions,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
    
  } catch (error) {
    logger.error('Error fetching user submissions:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to fetch submissions',
    });
  }
});

module.exports = router;
