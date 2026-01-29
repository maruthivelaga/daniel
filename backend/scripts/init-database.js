/**
 * DATABASE INITIALIZATION SCRIPT
 * 
 * Purpose:
 * - Create MongoDB collections with validation rules
 * - Create all necessary indexes
 * - Seed initial data (sample problems, admin user)
 * 
 * Usage:
 *   npm run init-db
 * 
 * WHY THIS SCRIPT?
 * 
 * 1. Schema Validation: MongoDB enforces rules at DB level (defense in depth)
 * 2. Indexes: Created upfront for optimal query performance
 * 3. Repeatability: Can rebuild database from scratch consistently
 * 4. Documentation: Serves as single source of truth for DB structure
 */

require('dotenv').config();
const mongoose = require('mongoose');
const { Problem, User, Submission, DailyAnalytics } = require('../models');

// ============================================================================
// VALIDATION SCHEMAS (JSON Schema)
// ============================================================================

/**
 * WHY JSON SCHEMA VALIDATION?
 * 
 * Even with Mongoose, database-level validation provides:
 * - Protection if someone uses MongoDB shell directly
 * - Protection if we add other services (e.g., Python microservice)
 * - Explicit documentation of constraints
 */

const problemValidation = {
  $jsonSchema: {
    bsonType: 'object',
    required: ['problem_id', 'title', 'difficulty', 'description', 'metadata', 'test_cases'],
    properties: {
      problem_id: {
        bsonType: 'string',
        pattern: '^[a-z0-9-]+$',
        description: 'Must be lowercase alphanumeric with hyphens (slug format)'
      },
      difficulty: {
        enum: ['easy', 'medium', 'hard'],
        description: 'Must be easy, medium, or hard'
      },
      'metadata.type': {
        enum: ['array', 'string', 'linked-list', 'tree', 'graph', 'dp', 
               'greedy', 'backtracking', 'binary-search', 'math', 'bit-manipulation'],
        description: 'Problem category for test generation'
      },
      'test_cases.visible': {
        bsonType: 'array',
        minItems: 2,
        description: 'Must have at least 2 visible tests'
      },
      'test_cases.hidden': {
        bsonType: 'array',
        minItems: 5,
        description: 'Must have at least 5 hidden tests for proper evaluation'
      }
    }
  }
};

const userValidation = {
  $jsonSchema: {
    bsonType: 'object',
    required: ['username', 'email', 'password_hash'],
    properties: {
      username: {
        bsonType: 'string',
        pattern: '^[a-z0-9_-]{3,30}$',
        description: 'Username must be 3-30 chars, lowercase alphanumeric with _ or -'
      },
      email: {
        bsonType: 'string',
        pattern: '^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$',
        description: 'Must be valid email format'
      },
      'progress.total_solved': {
        bsonType: 'int',
        minimum: 0,
        description: 'Cannot be negative'
      }
    }
  }
};

// ============================================================================
// DATABASE CONNECTION
// ============================================================================

async function connectDatabase() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/coding-platform', {
      // Connection options for production-ready setup
      maxPoolSize: 10,
      minPoolSize: 2,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });
    
    console.log('✓ Connected to MongoDB');
    console.log(`  Database: ${mongoose.connection.name}`);
    console.log(`  Host: ${mongoose.connection.host}`);
  } catch (error) {
    console.error('✗ MongoDB connection error:', error.message);
    process.exit(1);
  }
}

// ============================================================================
// CREATE COLLECTIONS WITH VALIDATION
// ============================================================================

async function createCollections() {
  const db = mongoose.connection.db;
  
  console.log('\n📦 Creating collections with validation...\n');
  
  // ========== PROBLEMS COLLECTION ==========
  try {
    await db.createCollection('problems', {
      validator: problemValidation,
      validationLevel: 'strict',  // Reject invalid documents
      validationAction: 'error'    // Throw error (vs. just warn)
    });
    console.log('✓ Created "problems" collection with validation');
  } catch (error) {
    if (error.code === 48) {
      console.log('⚠ "problems" collection already exists');
      // Update validation rules if they changed
      await db.command({
        collMod: 'problems',
        validator: problemValidation
      });
      console.log('✓ Updated validation rules for "problems"');
    } else {
      throw error;
    }
  }
  
  // ========== USERS COLLECTION ==========
  try {
    await db.createCollection('users', {
      validator: userValidation,
      validationLevel: 'strict',
      validationAction: 'error'
    });
    console.log('✓ Created "users" collection with validation');
  } catch (error) {
    if (error.code === 48) {
      console.log('⚠ "users" collection already exists');
      await db.command({
        collMod: 'users',
        validator: userValidation
      });
      console.log('✓ Updated validation rules for "users"');
    } else {
      throw error;
    }
  }
  
  // ========== SUBMISSIONS COLLECTION ==========
  try {
    await db.createCollection('submissions');
    console.log('✓ Created "submissions" collection');
  } catch (error) {
    if (error.code === 48) {
      console.log('⚠ "submissions" collection already exists');
    } else {
      throw error;
    }
  }
  
  // ========== ANALYTICS COLLECTION ==========
  try {
    await db.createCollection('dailyanalytics');
    console.log('✓ Created "dailyanalytics" collection');
  } catch (error) {
    if (error.code === 48) {
      console.log('⚠ "dailyanalytics" collection already exists');
    } else {
      throw error;
    }
  }
}

// ============================================================================
// CREATE INDEXES
// ============================================================================

async function createIndexes() {
  console.log('\n🔍 Creating indexes for optimal query performance...\n');
  
  // ========== PROBLEMS INDEXES ==========
  console.log('Creating indexes for "problems":');
  
  await Problem.collection.createIndex(
    { problem_id: 1 }, 
    { unique: true }
  );
  console.log('  ✓ Unique index on problem_id');
  
  await Problem.collection.createIndex(
    { 'metadata.type': 1, difficulty: 1, 'frequency.score': -1 }
  );
  console.log('  ✓ Compound index for filtered searches (type + difficulty + frequency)');
  
  await Problem.collection.createIndex(
    { tags: 1 }
  );
  console.log('  ✓ Index on tags for filtering');
  
  await Problem.collection.createIndex(
    { 'frequency.score': -1 }
  );
  console.log('  ✓ Index on frequency score for "most asked" queries');
  
  await Problem.collection.createIndex(
    { title: 'text', 'description.text': 'text', tags: 'text' }
  );
  console.log('  ✓ Text index for search functionality');
  
  // ========== USERS INDEXES ==========
  console.log('\nCreating indexes for "users":');
  
  await User.collection.createIndex(
    { username: 1 }, 
    { unique: true }
  );
  console.log('  ✓ Unique index on username');
  
  await User.collection.createIndex(
    { email: 1 }, 
    { unique: true }
  );
  console.log('  ✓ Unique index on email');
  
  await User.collection.createIndex(
    { 'progress.total_solved': -1 }
  );
  console.log('  ✓ Index on total_solved for leaderboard');
  
  await User.collection.createIndex(
    { 'progress.total_solved': -1, username: 1 }
  );
  console.log('  ✓ Compound index for leaderboard with username');
  
  // ========== SUBMISSIONS INDEXES ==========
  console.log('\nCreating indexes for "submissions":');
  
  await Submission.collection.createIndex(
    { user_id: 1, submitted_at: -1 }
  );
  console.log('  ✓ Compound index for user submission history');
  
  await Submission.collection.createIndex(
    { problem_id: 1, verdict: 1, 'execution_stats.total_time_ms': 1 }
  );
  console.log('  ✓ Compound index for problem leaderboard');
  
  await Submission.collection.createIndex(
    { submitted_at: 1 },
    { expireAfterSeconds: 94608000 }  // 3 years
  );
  console.log('  ✓ TTL index on submitted_at (auto-delete after 3 years)');
  
  // ========== ANALYTICS INDEXES ==========
  console.log('\nCreating indexes for "dailyanalytics":');
  
  await DailyAnalytics.collection.createIndex(
    { date: -1 },
    { unique: true }
  );
  console.log('  ✓ Unique descending index on date');
}

// ============================================================================
// SEED INITIAL DATA
// ============================================================================

async function seedData() {
  console.log('\n🌱 Seeding initial data...\n');
  
  // ========== CHECK IF ALREADY SEEDED ==========
  const existingProblems = await Problem.countDocuments();
  if (existingProblems > 0) {
    console.log(`⚠ Database already has ${existingProblems} problems. Skipping seed.`);
    console.log('  To re-seed, drop the database first.');
    return;
  }
  
  // ========== SEED SAMPLE PROBLEM ==========
  console.log('Creating sample problem: "Two Sum"...');
  
  const twoSumProblem = new Problem({
    problem_id: 'two-sum',
    title: 'Two Sum',
    difficulty: 'easy',
    
    description: {
      text: 'Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.\n\nYou may assume that each input would have exactly one solution, and you may not use the same element twice.\n\nYou can return the answer in any order.',
      
      html: '<p>Given an array of integers <code>nums</code> and an integer <code>target</code>, return <em>indices of the two numbers such that they add up to <code>target</code></em>.</p>\n\n<p>You may assume that each input would have <strong>exactly one solution</strong>, and you may not use the <em>same</em> element twice.</p>\n\n<p>You can return the answer in any order.</p>',
      
      examples: [
        {
          input: 'nums = [2,7,11,15], target = 9',
          output: '[0,1]',
          explanation: 'Because nums[0] + nums[1] == 9, we return [0, 1].'
        },
        {
          input: 'nums = [3,2,4], target = 6',
          output: '[1,2]'
        },
        {
          input: 'nums = [3,3], target = 6',
          output: '[0,1]'
        }
      ]
    },
    
    metadata: {
      type: 'array',
      subtypes: ['hash-table', 'two-pointer'],
      
      constraints: {
        array_length: { min: 2, max: 10000 },
        value_range: { min: -1000000000, max: 1000000000 },
        target_range: { min: -1000000000, max: 1000000000 }
      },
      
      expected_time_complexity: 'O(n)',
      expected_space_complexity: 'O(n)',
      
      function_signature: {
        name: 'twoSum',
        parameters: [
          { name: 'nums', type: 'array<int>' },
          { name: 'target', type: 'int' }
        ],
        return_type: 'array<int>'
      }
    },
    
    test_cases: {
      generation_strategy: {
        method: 'manual',
        rules_applied: ['sanity', 'edge', 'trap'],
        generated_at: new Date()
      },
      
      visible: [
        {
          id: 'example-1',
          input: [[2, 7, 11, 15], 9],
          output: [0, 1],
          explanation: 'Basic example from problem',
          category: 'sanity'
        },
        {
          id: 'example-2',
          input: [[3, 2, 4], 6],
          output: [1, 2],
          explanation: 'Solution not at first two positions',
          category: 'sanity'
        },
        {
          id: 'edge-duplicates',
          input: [[3, 3], 6],
          output: [0, 1],
          explanation: 'Array with duplicate values',
          category: 'edge'
        }
      ],
      
      hidden: [
        {
          id: 'trap-use-same-element',
          input: [[3, 2, 4], 6],
          output: [1, 2],
          category: 'trap',
          breaks: ['Solutions that use the same element twice']
        },
        {
          id: 'edge-min-size',
          input: [[1, 2], 3],
          output: [0, 1],
          category: 'edge',
          breaks: []
        },
        {
          id: 'stress-large-array',
          input: [Array.from({ length: 10000 }, (_, i) => i), 19999],
          output: [9999, 10000],
          category: 'stress',
          breaks: ['O(n²) brute force solutions (TLE)']
        },
        {
          id: 'trap-negative-numbers',
          input: [[-3, 4, 3, 90], 0],
          output: [0, 2],
          category: 'trap',
          breaks: ['Solutions assuming all positive numbers']
        },
        {
          id: 'trap-large-values',
          input: [[1000000000, -1000000000], 0],
          output: [0, 1],
          category: 'trap',
          breaks: ['Solutions with integer overflow']
        }
      ]
    },
    
    frequency: {
      companies: new Map([
        ['Google', { count: 15, last_asked: '2025-12' }],
        ['Amazon', { count: 12, last_asked: '2026-01' }],
        ['Meta', { count: 8, last_asked: '2025-11' }]
      ]),
      score: 85,
      contests: [
        { name: 'Weekly Contest 1', date: new Date('2020-01-15') }
      ]
    },
    
    tags: ['array', 'hash-table'],
    topics: ['arrays', 'hashing'],
    
    hints: [
      'A really brute force way would be to search for all possible pairs of numbers but that would be too slow. What is the fastest way to find if a number exists in a list?',
      'Try using a hash map to store the complement of each number as you iterate through the array.',
      'The complement of a number is target - current_number. Store visited numbers in a hash map and check if the complement exists.'
    ],
    
    solution: {
      approach: 'Use a hash map to store each number and its index as we iterate through the array. For each number, check if its complement (target - num) exists in the hash map. If it does, we\'ve found our pair. This approach reduces the time complexity from O(n²) to O(n) by trading space for time.',
      complexity: {
        time: 'O(n)',
        space: 'O(n)'
      },
      code: {
        python: `def twoSum(self, nums: List[int], target: int) -> List[int]:
    # Dictionary to store number -> index mapping
    num_map = {}
    
    for i, num in enumerate(nums):
        complement = target - num
        
        # Check if complement exists in our map
        if complement in num_map:
            return [num_map[complement], i]
        
        # Store current number and its index
        num_map[num] = i
    
    # No solution found (problem guarantees one exists)
    return []`,
        java: `public int[] twoSum(int[] nums, int target) {
    // HashMap to store number -> index mapping
    Map<Integer, Integer> map = new HashMap<>();
    
    for (int i = 0; i < nums.length; i++) {
        int complement = target - nums[i];
        
        // Check if complement exists in our map
        if (map.containsKey(complement)) {
            return new int[] { map.get(complement), i };
        }
        
        // Store current number and its index
        map.put(nums[i], i);
    }
    
    // No solution found (problem guarantees one exists)
    return new int[] {};
}`,
        cpp: `vector<int> twoSum(vector<int>& nums, int target) {
    // Unordered map to store number -> index mapping
    unordered_map<int, int> numMap;
    
    for (int i = 0; i < nums.size(); i++) {
        int complement = target - nums[i];
        
        // Check if complement exists in our map
        if (numMap.find(complement) != numMap.end()) {
            return {numMap[complement], i};
        }
        
        // Store current number and its index
        numMap[nums[i]] = i;
    }
    
    // No solution found (problem guarantees one exists)
    return {};
}`
      }
    },
    
    stats: {
      total_submissions: 125000,
      accepted_submissions: 87500,
      acceptance_rate: 70.0,
      avg_solve_time_minutes: 15
    },
    
    source: {
      origin: 'leetcode-classic',
      scraped_at: new Date(),
      url: 'https://leetcode.com/problems/two-sum/',
      license: 'read-only-educational'
    }
  });
  
  await twoSumProblem.save();
  console.log('✓ Created "Two Sum" problem');
  
  // ========== SEED ADMIN USER ==========
  const bcrypt = require('bcryptjs');
  const adminPasswordHash = await bcrypt.hash('admin123', 10);
  
  const adminUser = new User({
    username: 'admin',
    email: 'admin@codingplatform.com',
    password_hash: adminPasswordHash,
    
    profile: {
      full_name: 'Platform Admin',
      bio: 'System administrator account'
    },
    
    subscription: {
      tier: 'enterprise',
      started_at: new Date()
    }
  });
  
  await adminUser.save();
  console.log('✓ Created admin user (username: admin, password: admin123)');
  console.log('  ⚠ CHANGE PASSWORD IN PRODUCTION!');
  
  // ========== SEED TODAY'S ANALYTICS ==========
  const todayAnalytics = new DailyAnalytics({
    date: new Date(),
    global: {
      total_submissions: 0,
      unique_users: 1,
      acceptance_rate: 0
    },
    problems: [],
    trending: []
  });
  
  await todayAnalytics.save();
  console.log('✓ Created today\'s analytics document');
}

// ============================================================================
// VERIFICATION
// ============================================================================

async function verifySetup() {
  console.log('\n✅ Verification...\n');
  
  const problemCount = await Problem.countDocuments();
  console.log(`  Problems: ${problemCount}`);
  
  const userCount = await User.countDocuments();
  console.log(`  Users: ${userCount}`);
  
  const submissionCount = await Submission.countDocuments();
  console.log(`  Submissions: ${submissionCount}`);
  
  const analyticsCount = await DailyAnalytics.countDocuments();
  console.log(`  Analytics: ${analyticsCount}`);
  
  // List all indexes
  console.log('\n  Indexes created:');
  const indexes = await Problem.collection.indexes();
  indexes.forEach(idx => {
    console.log(`    - ${JSON.stringify(idx.key)}`);
  });
}

// ============================================================================
// MAIN EXECUTION
// ============================================================================

async function main() {
  console.log('========================================');
  console.log('DATABASE INITIALIZATION');
  console.log('========================================\n');
  
  console.log('This script will:');
  console.log('1. Connect to MongoDB');
  console.log('2. Create collections with validation');
  console.log('3. Create performance indexes');
  console.log('4. Seed initial data\n');
  
  try {
    await connectDatabase();
    await createCollections();
    await createIndexes();
    await seedData();
    await verifySetup();
    
    console.log('\n========================================');
    console.log('✅ DATABASE INITIALIZATION COMPLETE');
    console.log('========================================\n');
    
    console.log('Next steps:');
    console.log('1. Start backend: npm run dev');
    console.log('2. Test API: http://localhost:3001/api/problems');
    console.log('3. Login as admin: username=admin, password=admin123\n');
    
  } catch (error) {
    console.error('\n❌ Initialization failed:', error);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
    console.log('Closed database connection');
  }
}

// Run if executed directly
if (require.main === module) {
  main();
}

module.exports = { main };
