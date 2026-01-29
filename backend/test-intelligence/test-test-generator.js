/**
 * TEST SCRIPT FOR TEST GENERATOR
 * Demonstrates complete pipeline: Strategy → Actual Test Cases
 */

const TestGenerator = require('./test-generator');
const RulesEngine = require('./rules-engine');

// Mock logger
const mockLogger = {
  info: (...args) => console.log('[INFO]', ...args),
  warn: (...args) => console.warn('[WARN]', ...args),
  error: (...args) => console.error('[ERROR]', ...args)
};

require.cache[require.resolve('../utils/logger')] = {
  exports: mockLogger
};

const generator = new TestGenerator();
const rulesEngine = new RulesEngine();

// ==================== MOCK REFERENCE SOLUTIONS ====================

/**
 * Two Sum reference solution
 */
function twoSumSolution(input) {
  const { nums, target } = input;
  
  if (!nums || nums.length < 2) return null;
  
  const map = new Map();
  for (let i = 0; i < nums.length; i++) {
    const complement = target - nums[i];
    if (map.has(complement)) {
      return [map.get(complement), i];
    }
    map.set(nums[i], i);
  }
  
  return null;
}

/**
 * Valid Palindrome reference solution
 */
function isPalindromeSolution(input) {
  const { s } = input;
  
  if (!s) return true;
  
  // Clean string: lowercase, alphanumeric only
  const cleaned = s.toLowerCase().replace(/[^a-z0-9]/g, '');
  
  let left = 0;
  let right = cleaned.length - 1;
  
  while (left < right) {
    if (cleaned[left] !== cleaned[right]) {
      return false;
    }
    left++;
    right--;
  }
  
  return true;
}

// ==================== TEST PROBLEMS ====================

const twoSumProblem = {
  _id: 'problem_1',
  title: 'Two Sum',
  difficulty: 'easy',
  description: 'Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.',
  constraints: [
    { variable: 'nums.length', min: 2, max: 10000 },
    { variable: 'nums[i]', min: -1000000000, max: 1000000000 },
    { variable: 'target', min: -1000000000, max: 1000000000 }
  ],
  examples: [
    {
      input: { nums: [2, 7, 11, 15], target: 9 },
      output: [0, 1],
      explanation: 'Because nums[0] + nums[1] == 9, we return [0, 1]'
    },
    {
      input: { nums: [3, 2, 4], target: 6 },
      output: [1, 2]
    }
  ],
  enhanced_metadata: {
    problem_type: 'array',
    patterns: ['hash-table', 'two-pointer'],
    expected_max_complexity: 'O(n)',
    function_signature: {
      name: 'twoSum',
      parameters: [
        { name: 'nums', type: 'int[]' },
        { name: 'target', type: 'int' }
      ],
      return_type: 'int[]'
    }
  }
};

const palindromeProblem = {
  _id: 'problem_125',
  title: 'Valid Palindrome',
  difficulty: 'easy',
  description: 'A phrase is a palindrome if, after converting all uppercase letters into lowercase letters and removing all non-alphanumeric characters, it reads the same forward and backward.',
  constraints: [
    { variable: 's.length', min: 1, max: 200000 }
  ],
  examples: [
    {
      input: { s: 'A man, a plan, a canal: Panama' },
      output: true
    },
    {
      input: { s: 'race a car' },
      output: false
    }
  ],
  enhanced_metadata: {
    problem_type: 'string',
    patterns: ['two-pointer'],
    expected_max_complexity: 'O(n)',
    function_signature: {
      name: 'isPalindrome',
      parameters: [
        { name: 's', type: 'string' }
      ],
      return_type: 'boolean'
    }
  }
};

// ==================== RUN TESTS ====================

async function runDemo() {
  console.log('='.repeat(80));
  console.log('TEST GENERATOR DEMO - Strategy → Actual Test Cases');
  console.log('='.repeat(80));
  
  // Test 1: Two Sum
  console.log('\n[TEST 1] TWO SUM');
  console.log('-'.repeat(80));
  
  const twoSumStrategy = rulesEngine.generateStrategy(twoSumProblem);
  console.log('\n📋 STRATEGY:');
  console.log(`  Edge cases: ${twoSumStrategy.edge_cases.length}`);
  console.log(`  Trap cases: ${twoSumStrategy.trap_cases.length}`);
  console.log(`  Stress tests: ${twoSumStrategy.stress_tests.length}`);
  
  const twoSumTests = await generator.generateTestSuite(
    twoSumStrategy,
    twoSumProblem,
    twoSumSolution
  );
  
  console.log('\n✅ GENERATED TESTS:');
  console.log(`  Total: ${twoSumTests.total_tests}`);
  console.log(`  Visible: ${twoSumTests.visible_tests.length} (${Math.round(twoSumTests.visible_tests.length / twoSumTests.total_tests * 100)}%)`);
  console.log(`  Hidden: ${twoSumTests.hidden_tests.length} (${Math.round(twoSumTests.hidden_tests.length / twoSumTests.total_tests * 100)}%)`);
  
  console.log('\n📊 SAMPLE VISIBLE TESTS:');
  twoSumTests.visible_tests.slice(0, 3).forEach((test, idx) => {
    console.log(`  ${idx + 1}. [${test.category}] ${test.name || test.id}`);
    console.log(`     Input: ${JSON.stringify(test.input)}`);
    console.log(`     Expected: ${JSON.stringify(test.expected)}`);
  });
  
  console.log('\n📊 SAMPLE HIDDEN TESTS:');
  twoSumTests.hidden_tests.slice(0, 3).forEach((test, idx) => {
    console.log(`  ${idx + 1}. [${test.category}] ${test.name || test.id}`);
    console.log(`     Input: ${JSON.stringify(test.input).substring(0, 100)}${JSON.stringify(test.input).length > 100 ? '...' : ''}`);
    console.log(`     Expected: ${JSON.stringify(test.expected)}`);
  });
  
  // Test 2: Valid Palindrome
  console.log('\n\n[TEST 2] VALID PALINDROME');
  console.log('-'.repeat(80));
  
  const palindromeStrategy = rulesEngine.generateStrategy(palindromeProblem);
  console.log('\n📋 STRATEGY:');
  console.log(`  Edge cases: ${palindromeStrategy.edge_cases.length}`);
  console.log(`  Trap cases: ${palindromeStrategy.trap_cases.length}`);
  console.log(`  Stress tests: ${palindromeStrategy.stress_tests.length}`);
  
  const palindromeTests = await generator.generateTestSuite(
    palindromeStrategy,
    palindromeProblem,
    isPalindromeSolution
  );
  
  console.log('\n✅ GENERATED TESTS:');
  console.log(`  Total: ${palindromeTests.total_tests}`);
  console.log(`  Visible: ${palindromeTests.visible_tests.length} (${Math.round(palindromeTests.visible_tests.length / palindromeTests.total_tests * 100)}%)`);
  console.log(`  Hidden: ${palindromeTests.hidden_tests.length} (${Math.round(palindromeTests.hidden_tests.length / palindromeTests.total_tests * 100)}%)`);
  
  console.log('\n📊 SAMPLE VISIBLE TESTS:');
  palindromeTests.visible_tests.slice(0, 3).forEach((test, idx) => {
    console.log(`  ${idx + 1}. [${test.category}] ${test.name || test.id}`);
    console.log(`     Input: ${JSON.stringify(test.input)}`);
    console.log(`     Expected: ${JSON.stringify(test.expected)}`);
  });
  
  console.log('\n📊 SAMPLE HIDDEN TESTS:');
  palindromeTests.hidden_tests.slice(0, 3).forEach((test, idx) => {
    console.log(`  ${idx + 1}. [${test.category}] ${test.name || test.id}`);
    console.log(`     Input: ${JSON.stringify(test.input).substring(0, 80)}${JSON.stringify(test.input).length > 80 ? '...' : ''}`);
    console.log(`     Expected: ${JSON.stringify(test.expected)}`);
  });
  
  // Summary
  console.log('\n' + '='.repeat(80));
  console.log('SUMMARY');
  console.log('='.repeat(80));
  console.log(`✓ Two Sum: ${twoSumTests.total_tests} tests generated`);
  console.log(`  - ${twoSumTests.visible_tests.length} visible, ${twoSumTests.hidden_tests.length} hidden`);
  console.log(`  - Categories: sanity (${twoSumTests.visible_tests.filter(t => t.category === 'sanity').length}), edge, trap, stress`);
  
  console.log(`\n✓ Palindrome: ${palindromeTests.total_tests} tests generated`);
  console.log(`  - ${palindromeTests.visible_tests.length} visible, ${palindromeTests.hidden_tests.length} hidden`);
  console.log(`  - Categories: sanity (${palindromeTests.visible_tests.filter(t => t.category === 'sanity').length}), edge, trap, stress`);
  
  console.log('\n🎉 Test generation pipeline complete!');
  console.log('\nNext step: Save tests to MongoDB and integrate with Judge System');
}

// Run demo
runDemo().catch(console.error);
