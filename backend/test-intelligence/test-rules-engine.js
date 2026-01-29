/**
 * TEST SCRIPT FOR RULES ENGINE
 * Demonstrates how rules generate strategies for different problem types
 */

const RulesEngine = require('./rules-engine');

// Mock logger to avoid dependency
const mockLogger = {
  info: (...args) => console.log('[INFO]', ...args),
  error: (...args) => console.error('[ERROR]', ...args)
};

// Replace logger
require.cache[require.resolve('../utils/logger')] = {
  exports: mockLogger
};

const engine = new RulesEngine();

// Test Problem 1: Two Sum (Array + Hash Table)
const twoSumMetadata = {
  _id: 'problem_1',
  title: 'Two Sum',
  difficulty: 'easy',
  description: 'Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.',
  tags: ['array', 'hash-table'],
  constraints: [
    { variable: 'nums.length', min: 2, max: 10000 },
    { variable: 'nums[i]', min: -1000000000, max: 1000000000 },
    { variable: 'target', min: -1000000000, max: 1000000000 }
  ],
  enhanced_metadata: {
    problem_type: 'array',
    patterns: ['hash-table', 'two-pointer'],
    expected_max_complexity: 'O(n)'
  }
};

// Test Problem 2: Valid Palindrome (String)
const palindromeMetadata = {
  _id: 'problem_125',
  title: 'Valid Palindrome',
  difficulty: 'easy',
  description: 'A phrase is a palindrome if, after converting all uppercase letters into lowercase letters and removing all non-alphanumeric characters, it reads the same forward and backward.',
  tags: ['string', 'two-pointer'],
  constraints: [
    { variable: 's.length', min: 1, max: 200000 }
  ],
  enhanced_metadata: {
    problem_type: 'string',
    patterns: ['two-pointer'],
    expected_max_complexity: 'O(n)'
  }
};

// Test Problem 3: Course Schedule (Graph + DFS)
const courseScheduleMetadata = {
  _id: 'problem_207',
  title: 'Course Schedule',
  difficulty: 'medium',
  description: 'There are a total of numCourses courses. Some courses may have prerequisites. Return true if you can finish all courses. Detect cycle in directed graph.',
  tags: ['graph', 'dfs', 'topological-sort'],
  constraints: [
    { variable: 'numCourses', min: 1, max: 2000 },
    { variable: 'prerequisites.length', min: 0, max: 5000 }
  ],
  enhanced_metadata: {
    problem_type: 'graph',
    patterns: ['dfs', 'cycle-detection'],
    expected_max_complexity: 'O(V + E)'
  }
};

// Test Problem 4: Longest Increasing Subsequence (DP)
const lisMetadata = {
  _id: 'problem_300',
  title: 'Longest Increasing Subsequence',
  difficulty: 'medium',
  description: 'Given an integer array nums, return the length of the longest strictly increasing subsequence.',
  tags: ['dynamic-programming', 'binary-search'],
  constraints: [
    { variable: 'nums.length', min: 1, max: 2500 },
    { variable: 'nums[i]', min: -10000, max: 10000 }
  ],
  enhanced_metadata: {
    problem_type: 'dynamic-programming',
    patterns: ['memoization'],
    expected_max_complexity: 'O(n log n)'
  }
};

console.log('='.repeat(80));
console.log('RULES ENGINE TEST - STRATEGY GENERATION');
console.log('='.repeat(80));

// Test 1: Array Problem
console.log('\n[TEST 1] TWO SUM (Array Problem)');
console.log('-'.repeat(80));
const twoSumStrategy = engine.generateStrategy(twoSumMetadata);
console.log(JSON.stringify(twoSumStrategy, null, 2));

// Test 2: String Problem
console.log('\n[TEST 2] VALID PALINDROME (String Problem)');
console.log('-'.repeat(80));
const palindromeStrategy = engine.generateStrategy(palindromeMetadata);
console.log(JSON.stringify(palindromeStrategy, null, 2));

// Test 3: Graph Problem
console.log('\n[TEST 3] COURSE SCHEDULE (Graph Problem)');
console.log('-'.repeat(80));
const graphStrategy = engine.generateStrategy(courseScheduleMetadata);
console.log(JSON.stringify(graphStrategy, null, 2));

// Test 4: DP Problem
console.log('\n[TEST 4] LONGEST INCREASING SUBSEQUENCE (DP Problem)');
console.log('-'.repeat(80));
const dpStrategy = engine.generateStrategy(lisMetadata);
console.log(JSON.stringify(dpStrategy, null, 2));

console.log('\n' + '='.repeat(80));
console.log('SUMMARY');
console.log('='.repeat(80));
console.log(`✓ Two Sum: ${twoSumStrategy.edge_cases.length} edge cases, ${twoSumStrategy.trap_cases.length} trap cases`);
console.log(`✓ Palindrome: ${palindromeStrategy.edge_cases.length} edge cases, ${twoSumStrategy.trap_cases.length} trap cases`);
console.log(`✓ Graph: ${graphStrategy.edge_cases.length} edge cases, ${graphStrategy.trap_cases.length} trap cases`);
console.log(`✓ DP: ${dpStrategy.edge_cases.length} edge cases, ${dpStrategy.trap_cases.length} trap cases`);
console.log('\nAll strategies generated successfully! 🎉');
