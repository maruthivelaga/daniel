/**
 * ==========================================
 * Verdict Engine
 * ==========================================
 * 
 * Determines final verdict for code submissions
 * 
 * Verdict Types:
 * - AC (Accepted): All test cases passed
 * - WA (Wrong Answer): Output doesn't match expected
 * - TLE (Time Limit Exceeded): Execution took too long
 * - MLE (Memory Limit Exceeded): Memory usage exceeded limit
 * - RE (Runtime Error): Code crashed during execution
 * - CE (Compilation Error): Code failed to compile
 * 
 * Verdict Priority (highest to lowest):
 * CE > RE > TLE > MLE > WA > AC
 */

const logger = require('../utils/logger');

/**
 * Verdict codes and descriptions
 */
const VERDICTS = {
  AC: {
    code: 'AC',
    name: 'Accepted',
    description: 'All test cases passed',
    color: 'green',
    points: 100,
  },
  WA: {
    code: 'WA',
    name: 'Wrong Answer',
    description: 'Output does not match expected result',
    color: 'red',
    points: 0,
  },
  TLE: {
    code: 'TLE',
    name: 'Time Limit Exceeded',
    description: 'Execution time exceeded the time limit',
    color: 'orange',
    points: 0,
  },
  MLE: {
    code: 'MLE',
    name: 'Memory Limit Exceeded',
    description: 'Memory usage exceeded the limit',
    color: 'orange',
    points: 0,
  },
  RE: {
    code: 'RE',
    name: 'Runtime Error',
    description: 'Code crashed during execution',
    color: 'red',
    points: 0,
  },
  CE: {
    code: 'CE',
    name: 'Compilation Error',
    description: 'Code failed to compile',
    color: 'yellow',
    points: 0,
  },
  SYSTEM_ERROR: {
    code: 'SYSTEM_ERROR',
    name: 'System Error',
    description: 'Internal judge system error',
    color: 'gray',
    points: 0,
  },
};

/**
 * Calculate verdict for a submission
 * 
 * @param {Array<Object>} testResults - Array of test case results
 * @returns {Object} Verdict details
 */
function calculateVerdict(testResults) {
  if (!testResults || testResults.length === 0) {
    return {
      ...VERDICTS.SYSTEM_ERROR,
      message: 'No test results available',
    };
  }
  
  // Count verdicts
  const verdictCounts = {};
  let firstFailure = null;
  
  for (const result of testResults) {
    const verdict = result.verdict || 'SYSTEM_ERROR';
    verdictCounts[verdict] = (verdictCounts[verdict] || 0) + 1;
    
    if (verdict !== 'AC' && !firstFailure) {
      firstFailure = result;
    }
  }
  
  // Determine overall verdict (priority order)
  const priority = ['CE', 'SYSTEM_ERROR', 'RE', 'TLE', 'MLE', 'WA', 'AC'];
  let finalVerdict = 'AC';
  
  for (const verdict of priority) {
    if (verdictCounts[verdict] > 0) {
      finalVerdict = verdict;
      break;
    }
  }
  
  // Calculate statistics
  const totalTests = testResults.length;
  const passedTests = verdictCounts.AC || 0;
  const failedTests = totalTests - passedTests;
  
  const totalTime = testResults.reduce(
    (sum, r) => sum + (r.execution_time_ms || 0),
    0
  );
  const avgTime = totalTime / totalTests;
  const maxTime = Math.max(...testResults.map(r => r.execution_time_ms || 0));
  
  // Build result
  const verdictInfo = VERDICTS[finalVerdict] || VERDICTS.SYSTEM_ERROR;
  
  return {
    ...verdictInfo,
    total_tests: totalTests,
    passed_tests: passedTests,
    failed_tests: failedTests,
    verdict_counts: verdictCounts,
    total_time_ms: totalTime,
    avg_time_ms: avgTime,
    max_time_ms: maxTime,
    first_failure: firstFailure,
    message: buildVerdictMessage(finalVerdict, passedTests, totalTests, firstFailure),
  };
}

/**
 * Build user-friendly verdict message
 */
function buildVerdictMessage(verdict, passedTests, totalTests, firstFailure) {
  if (verdict === 'AC') {
    return `✓ All ${totalTests} test cases passed! Great job!`;
  }
  
  if (verdict === 'WA') {
    return `✗ Wrong Answer on test case ${firstFailure?.test_case_id || '?'}. ${passedTests}/${totalTests} tests passed.`;
  }
  
  if (verdict === 'TLE') {
    return `⏱ Time Limit Exceeded on test case ${firstFailure?.test_case_id || '?'}. Try optimizing your solution.`;
  }
  
  if (verdict === 'MLE') {
    return `💾 Memory Limit Exceeded on test case ${firstFailure?.test_case_id || '?'}. Try reducing memory usage.`;
  }
  
  if (verdict === 'RE') {
    return `⚠ Runtime Error on test case ${firstFailure?.test_case_id || '?'}: ${firstFailure?.error_detail || 'Unknown error'}`;
  }
  
  if (verdict === 'CE') {
    return `🔧 Compilation Error: ${firstFailure?.error_detail || 'Code failed to compile'}`;
  }
  
  return `❌ Submission failed: ${verdict}`;
}

/**
 * Compare two values for equality
 * Handles various data types (primitives, arrays, objects)
 */
function deepEqual(a, b) {
  // Handle null/undefined
  if (a === null || b === null || a === undefined || b === undefined) {
    return a === b;
  }
  
  // Handle primitives
  if (typeof a !== 'object' || typeof b !== 'object') {
    return a === b;
  }
  
  // Handle arrays
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    
    for (let i = 0; i < a.length; i++) {
      if (!deepEqual(a[i], b[i])) return false;
    }
    
    return true;
  }
  
  // Handle objects
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  
  if (keysA.length !== keysB.length) return false;
  
  for (const key of keysA) {
    if (!deepEqual(a[key], b[key])) return false;
  }
  
  return true;
}

/**
 * Format test result for display
 */
function formatTestResult(result) {
  const verdictInfo = VERDICTS[result.verdict] || VERDICTS.SYSTEM_ERROR;
  
  return {
    test_case_id: result.test_case_id,
    verdict: verdictInfo.code,
    verdict_name: verdictInfo.name,
    input: result.input,
    expected: result.expected,
    actual: result.actual,
    execution_time_ms: result.execution_time_ms,
    error_detail: result.error_detail,
  };
}

/**
 * Generate submission report
 */
function generateSubmissionReport(submission, verdictResult, testResults) {
  return {
    submission_id: submission.submission_id,
    problem_id: submission.problem_id,
    user_id: submission.user_id,
    language: submission.language,
    
    // Verdict
    verdict: verdictResult.code,
    verdict_name: verdictResult.name,
    verdict_description: verdictResult.description,
    verdict_message: verdictResult.message,
    verdict_color: verdictResult.color,
    points: verdictResult.points,
    
    // Statistics
    total_tests: verdictResult.total_tests,
    passed_tests: verdictResult.passed_tests,
    failed_tests: verdictResult.failed_tests,
    verdict_counts: verdictResult.verdict_counts,
    
    // Performance
    total_time_ms: verdictResult.total_time_ms,
    avg_time_ms: verdictResult.avg_time_ms,
    max_time_ms: verdictResult.max_time_ms,
    
    // Test results (detailed)
    test_results: testResults.map(formatTestResult),
    
    // First failure (for debugging)
    first_failure: verdictResult.first_failure
      ? formatTestResult(verdictResult.first_failure)
      : null,
    
    // Timestamps
    submitted_at: submission.submitted_at || new Date(),
    judged_at: new Date(),
  };
}

module.exports = {
  VERDICTS,
  calculateVerdict,
  deepEqual,
  formatTestResult,
  generateSubmissionReport,
};
