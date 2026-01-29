/**
 * ==========================================
 * Judge Service
 * ==========================================
 * 
 * High-level judge orchestration
 * Coordinates code execution, verdict calculation, and result storage
 */

const dockerExecutor = require('./docker-executor');
const verdictEngine = require('./verdict-engine');
const logger = require('../utils/logger');
const Problem = require('../models').Problem;
const Submission = require('../models').Submission;

/**
 * Judge a code submission
 * 
 * @param {Object} submission - Submission object
 * @param {string} submission.problem_id - Problem ID
 * @param {string} submission.user_id - User ID
 * @param {string} submission.code - User's code
 * @param {string} submission.language - Programming language
 * @returns {Promise<Object>} Judgment result
 */
async function judgeSubmission(submission) {
  logger.info(`Judging submission`, {
    problem_id: submission.problem_id,
    user_id: submission.user_id,
    language: submission.language,
  });
  
  try {
    // Fetch problem with test cases
    const problem = await Problem.findOne({ problem_id: submission.problem_id })
      .select('test_cases constraints')
      .lean();
    
    if (!problem) {
      throw new Error(`Problem not found: ${submission.problem_id}`);
    }
    
    if (!problem.test_cases || problem.test_cases.length === 0) {
      throw new Error(`No test cases found for problem: ${submission.problem_id}`);
    }
    
    // Execute code against test cases
    const executionResults = await dockerExecutor.executeTestSuite(
      submission.language,
      submission.code,
      problem.test_cases,
      {
        stopOnFirstFailure: false, // Run all tests
        maxExecutionTime: 120000, // 2 minutes total
      }
    );
    
    // Calculate verdict
    const verdictResult = verdictEngine.calculateVerdict(executionResults.results);
    
    // Generate submission report
    const report = verdictEngine.generateSubmissionReport(
      submission,
      verdictResult,
      executionResults.results
    );
    
    // Save submission to database
    const submissionDoc = new Submission({
      submission_id: generateSubmissionId(),
      problem_id: submission.problem_id,
      user_id: submission.user_id,
      code: submission.code,
      language: submission.language,
      verdict: verdictResult.code,
      execution_time_ms: verdictResult.total_time_ms,
      memory_kb: 0, // TODO: Implement memory tracking
      test_results: executionResults.results,
      passed_tests: verdictResult.passed_tests,
      total_tests: verdictResult.total_tests,
      submitted_at: new Date(),
    });
    
    await submissionDoc.save();
    
    logger.info(`Submission judged: ${verdictResult.code}`, {
      submission_id: submissionDoc.submission_id,
      passed: verdictResult.passed_tests,
      total: verdictResult.total_tests,
    });
    
    return {
      ...report,
      submission_id: submissionDoc.submission_id,
    };
    
  } catch (error) {
    logger.error('Judge error:', error);
    
    return {
      verdict: 'SYSTEM_ERROR',
      verdict_name: 'System Error',
      verdict_message: `Judge system error: ${error.message}`,
      error: error.message,
    };
  }
}

/**
 * Test code against sample test cases only
 * (Does not save submission)
 */
async function testCode(problemId, code, language) {
  logger.info(`Testing code for problem ${problemId}`);
  
  try {
    // Fetch problem with sample test cases only
    const problem = await Problem.findOne({ problem_id: problemId })
      .select('test_cases')
      .lean();
    
    if (!problem) {
      throw new Error(`Problem not found: ${problemId}`);
    }
    
    // Filter only visible test cases
    const visibleTests = problem.test_cases
      .filter(tc => tc.visibility === 'visible')
      .slice(0, 5); // Limit to 5 sample tests
    
    if (visibleTests.length === 0) {
      throw new Error('No sample test cases available');
    }
    
    // Execute code
    const executionResults = await dockerExecutor.executeTestSuite(
      language,
      code,
      visibleTests,
      {
        stopOnFirstFailure: true, // Stop on first failure for testing
        maxExecutionTime: 30000, // 30 seconds
      }
    );
    
    // Calculate verdict
    const verdictResult = verdictEngine.calculateVerdict(executionResults.results);
    
    return {
      verdict: verdictResult.code,
      verdict_name: verdictResult.name,
      verdict_message: verdictResult.message,
      passed_tests: verdictResult.passed_tests,
      total_tests: verdictResult.total_tests,
      test_results: executionResults.results.map(verdictEngine.formatTestResult),
    };
    
  } catch (error) {
    logger.error('Test error:', error);
    throw error;
  }
}

/**
 * Run code against ONLY visible test cases (for "Run Code" feature)
 * Similar to LeetCode's run functionality
 * Does NOT save to database
 * 
 * @param {Object} params
 * @param {Object} params.problem - Problem document with test cases
 * @param {string} params.code - User's code
 * @param {string} params.language - Programming language
 * @param {string} params.userId - User ID (for logging only)
 * @returns {Promise<Object>} Test results with detailed output
 */
async function runVisibleTests({ problem, code, language, userId }) {
  logger.info(`[Run Code] Running visible tests`, {
    problem_id: problem.problem_id,
    user_id: userId,
    language,
    visible_tests: problem.test_cases.visible?.length || 0
  });
  
  try {
    const visibleTests = problem.test_cases.visible || [];
    
    if (visibleTests.length === 0) {
      throw new Error('No visible test cases available');
    }
    
    // Execute code against visible tests only
    const executionResults = await dockerExecutor.executeTestSuite(
      language,
      code,
      visibleTests,
      {
        stopOnFirstFailure: false, // Run all visible tests even if one fails
        maxExecutionTime: 30000, // 30 seconds total
        captureOutput: true // Capture actual output for comparison
      }
    );
    
    // Format results with detailed information
    const testResults = executionResults.results.map((result, index) => {
      const testCase = visibleTests[index];
      
      return {
        test_id: testCase.id,
        test_number: index + 1,
        input: testCase.input,
        expected_output: testCase.output,
        actual_output: result.actual_output || result.output,
        passed: result.passed || result.verdict === 'AC',
        execution_time_ms: result.time_ms || 0,
        memory_kb: result.memory_kb || 0,
        error: result.error || null,
        explanation: testCase.explanation || '',
        verdict: result.verdict || (result.passed ? 'AC' : 'WA')
      };
    });
    
    // Calculate summary
    const passedCount = testResults.filter(r => r.passed).length;
    const totalCount = testResults.length;
    const totalTime = testResults.reduce((sum, r) => sum + (r.execution_time_ms || 0), 0);
    const maxMemory = Math.max(...testResults.map(r => r.memory_kb || 0));
    
    logger.info(`[Run Code] Completed`, {
      problem_id: problem.problem_id,
      passed: passedCount,
      total: totalCount,
      time_ms: totalTime
    });
    
    return {
      test_results: testResults,
      passed_count: passedCount,
      failed_count: totalCount - passedCount,
      total_count: totalCount,
      total_time_ms: totalTime,
      memory_kb: maxMemory
    };
    
  } catch (error) {
    logger.error('[Run Code] Execution failed:', error);
    throw error;
  }
}

/**
 * Generate unique submission ID
 */
function generateSubmissionId() {
  return `sub_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Initialize judge system (build Docker images)
 */
async function initialize() {
  logger.info('Initializing judge system...');
  
  try {
    await dockerExecutor.buildImages();
    logger.info('✓ Judge system initialized successfully');
  } catch (error) {
    logger.error('Failed to initialize judge system:', error);
    throw error;
  }
}

module.exports = {
  judgeSubmission,
  testCode,
  runVisibleTests,
  initialize,
};
