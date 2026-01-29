/**
 * MIGRATION SCRIPT: Regenerate Test Cases for Existing Problems
 * 
 * Upgrades all existing problems to use the comprehensive test generator
 * Generates 1200+ test cases per problem (visible, hidden, edge_cases, performance_tests)
 * 
 * Usage:
 *   node scripts/migrate-comprehensive-tests.js
 *   node scripts/migrate-comprehensive-tests.js --problem-id=two-sum
 *   node scripts/migrate-comprehensive-tests.js --limit=10
 */

require('dotenv').config();
const mongoose = require('mongoose');
const { Problem } = require('../models');
const ComprehensiveTestGenerator = require('../test-intelligence/comprehensive-test-generator');
const logger = require('../utils/logger');

// Parse CLI arguments
const args = process.argv.slice(2);
const options = {
  problemId: null,
  limit: null,
  dryRun: false
};

args.forEach(arg => {
  if (arg.startsWith('--problem-id=')) {
    options.problemId = arg.split('=')[1];
  } else if (arg.startsWith('--limit=')) {
    options.limit = parseInt(arg.split('=')[1]);
  } else if (arg === '--dry-run') {
    options.dryRun = true;
  }
});

async function migrateTests() {
  try {
    // Connect to database
    await mongoose.connect(
      process.env.MONGODB_URI || 'mongodb://localhost:27017/coding-platform'
    );
    console.log('✓ Connected to MongoDB\n');

    // Build query
    const query = {};
    if (options.problemId) {
      query.problem_id = options.problemId;
    }

    // Get problems to migrate
    let problems = await Problem.find(query);
    
    if (options.limit) {
      problems = problems.slice(0, options.limit);
    }

    console.log(`Found ${problems.length} problems to migrate\n`);

    if (options.dryRun) {
      console.log('DRY RUN MODE - No changes will be saved\n');
    }

    const generator = new ComprehensiveTestGenerator();
    const results = {
      total: problems.length,
      succeeded: [],
      failed: [],
      stats: {
        total_tests_generated: 0,
        avg_tests_per_problem: 0
      }
    };

    // Process each problem
    for (let i = 0; i < problems.length; i++) {
      const problem = problems[i];
      console.log(`[${i + 1}/${problems.length}] Processing: ${problem.title}`);
      console.log(`  Problem ID: ${problem.problem_id}`);
      console.log(`  Current tests: ${problem.test_cases.visible.length} visible, ${problem.test_cases.hidden.length} hidden`);

      try {
        // Generate comprehensive test suite
        const startTime = Date.now();
        const testSuite = await generator.generateComprehensiveTestSuite(problem);
        const duration = Date.now() - startTime;

        const totalTests = testSuite.stats.total_count;
        console.log(`  ✓ Generated ${totalTests} tests in ${duration}ms`);
        console.log(`    - Visible: ${testSuite.visible.length}`);
        console.log(`    - Hidden: ${testSuite.hidden.length}`);
        console.log(`    - Edge Cases: ${testSuite.edge_cases.length}`);
        console.log(`    - Performance: ${testSuite.performance_tests.length}`);

        // Update problem (if not dry run)
        if (!options.dryRun) {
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
            stats: {
              total_count: totalTests,
              by_category: testSuite.stats.by_category,
              avg_execution_time: 0,
              max_memory_used: 0
            }
          };

          await problem.save();
          console.log(`  ✓ Saved to database\n`);
        } else {
          console.log(`  (Skipped save - dry run mode)\n`);
        }

        results.succeeded.push({
          problem_id: problem.problem_id,
          title: problem.title,
          tests_generated: totalTests,
          duration_ms: duration
        });

        results.stats.total_tests_generated += totalTests;

      } catch (error) {
        console.log(`  ✗ Failed: ${error.message}\n`);
        results.failed.push({
          problem_id: problem.problem_id,
          title: problem.title,
          error: error.message
        });
      }
    }

    // Calculate statistics
    if (results.succeeded.length > 0) {
      results.stats.avg_tests_per_problem = Math.floor(
        results.stats.total_tests_generated / results.succeeded.length
      );
    }

    // Print summary
    console.log('\n' + '='.repeat(60));
    console.log('MIGRATION SUMMARY');
    console.log('='.repeat(60));
    console.log(`Total problems: ${results.total}`);
    console.log(`Succeeded: ${results.succeeded.length}`);
    console.log(`Failed: ${results.failed.length}`);
    console.log(`Total tests generated: ${results.stats.total_tests_generated.toLocaleString()}`);
    console.log(`Average tests per problem: ${results.stats.avg_tests_per_problem}`);

    if (results.failed.length > 0) {
      console.log('\nFailed problems:');
      results.failed.forEach(f => {
        console.log(`  - ${f.problem_id}: ${f.error}`);
      });
    }

    console.log('\n✓ Migration complete!\n');

    if (options.dryRun) {
      console.log('⚠ DRY RUN - No changes were saved to database');
    } else {
      console.log('✓ All changes saved to database');
    }

  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
    console.log('\n✓ Database connection closed');
  }
}

// Run migration
migrateTests();
