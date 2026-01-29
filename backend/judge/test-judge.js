/**
 * Test script for Judge System
 * Demonstrates Docker-based code execution
 */

const judgeService = require('./index');
const logger = require('../utils/logger');

async function testJudgeSystem() {
  console.log('\n' + '='.repeat(60));
  console.log('JUDGE SYSTEM TEST');
  console.log('='.repeat(60) + '\n');
  
  try {
    // Initialize judge (build Docker images)
    console.log('📦 Building Docker images...\n');
    await judgeService.initialize();
    console.log('\n✓ Docker images built successfully\n');
    
    // Test 1: Correct Python solution
    console.log('─'.repeat(60));
    console.log('TEST 1: Correct Python Solution (Two Sum)');
    console.log('─'.repeat(60));
    
    const correctPythonCode = `
def twoSum(nums, target):
    seen = {}
    for i, num in enumerate(nums):
        complement = target - num
        if complement in seen:
            return [seen[complement], i]
        seen[num] = i
    return []
`;
    
    const result1 = await judgeService.testCode(
      'two-sum',
      correctPythonCode,
      'python'
    );
    
    console.log(`\nVerdict: ${result1.verdict_name} (${result1.verdict})`);
    console.log(`Message: ${result1.verdict_message}`);
    console.log(`Passed: ${result1.passed_tests}/${result1.total_tests}`);
    console.log('\nTest Results:');
    result1.test_results.forEach((tr, i) => {
      console.log(`  Test ${i + 1}: ${tr.verdict_name} (${tr.execution_time_ms}ms)`);
    });
    
    // Test 2: Wrong Python solution
    console.log('\n' + '─'.repeat(60));
    console.log('TEST 2: Wrong Python Solution (Always returns [0, 1])');
    console.log('─'.repeat(60));
    
    const wrongPythonCode = `
def twoSum(nums, target):
    return [0, 1]  # Always wrong!
`;
    
    const result2 = await judgeService.testCode(
      'two-sum',
      wrongPythonCode,
      'python'
    );
    
    console.log(`\nVerdict: ${result2.verdict_name} (${result2.verdict})`);
    console.log(`Message: ${result2.verdict_message}`);
    console.log(`Passed: ${result2.passed_tests}/${result2.total_tests}`);
    
    // Test 3: TLE Python solution (infinite loop)
    console.log('\n' + '─'.repeat(60));
    console.log('TEST 3: Time Limit Exceeded (Infinite Loop)');
    console.log('─'.repeat(60));
    
    const tlePythonCode = `
def twoSum(nums, target):
    while True:
        pass  # Infinite loop!
`;
    
    const result3 = await judgeService.testCode(
      'two-sum',
      tlePythonCode,
      'python'
    );
    
    console.log(`\nVerdict: ${result3.verdict_name} (${result3.verdict})`);
    console.log(`Message: ${result3.verdict_message}`);
    
    // Test 4: Runtime Error (division by zero)
    console.log('\n' + '─'.repeat(60));
    console.log('TEST 4: Runtime Error (Division by Zero)');
    console.log('─'.repeat(60));
    
    const rePythonCode = `
def twoSum(nums, target):
    x = 1 / 0  # Runtime error!
    return []
`;
    
    const result4 = await judgeService.testCode(
      'two-sum',
      rePythonCode,
      'python'
    );
    
    console.log(`\nVerdict: ${result4.verdict_name} (${result4.verdict})`);
    console.log(`Message: ${result4.verdict_message}`);
    
    console.log('\n' + '='.repeat(60));
    console.log('✓ ALL JUDGE TESTS COMPLETED');
    console.log('='.repeat(60) + '\n');
    
  } catch (error) {
    console.error('\n❌ Test failed:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

// Run tests if called directly
if (require.main === module) {
  testJudgeSystem();
}

module.exports = { testJudgeSystem };
