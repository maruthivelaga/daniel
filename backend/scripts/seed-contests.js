/**
 * SEED CONTESTS - Create Sample Contests from Existing Problems
 * 
 * Generates realistic coding contests using our 50 problems:
 * - Weekly Contests (4 problems, 90 min)
 * - Biweekly Contests (4 problems, 90 min)  
 * - Monthly Challenges (6 problems, 120 min)
 * - Sprint Contests (2 problems, 45 min)
 * 
 * Usage: node scripts/seed-contests.js
 */

require('dotenv').config();
const mongoose = require('mongoose');
const { Problem, Contest } = require('../models');

// ============================================================================
// CONTEST TEMPLATES
// ============================================================================

const CONTEST_TEMPLATES = [
  {
    contest_id: 'weekly-contest-1',
    title: 'Weekly Contest #1 - Array Mastery',
    description: 'Focus on fundamental array manipulation and algorithms. Perfect for beginners and intermediate coders.',
    type: 'local', // Schema only allows 'global' or 'local'
    contest_type: 'weekly', // Custom field for display
    difficulty_distribution: { easy: 2, medium: 2, hard: 0 },
    duration_minutes: 90,
    start_time: new Date('2026-02-01T10:00:00Z'),
    tags_filter: ['array', 'hash-table'],
    problem_count: 4
  },
  {
    contest_id: 'biweekly-contest-1',
    title: 'Biweekly Contest #1 - String Masters',
    description: 'Test your string manipulation skills with challenging problems.',
    type: 'local',
    contest_type: 'biweekly',
    difficulty_distribution: { easy: 1, medium: 2, hard: 1 },
    duration_minutes: 90,
    start_time: new Date('2026-02-08T14:00:00Z'),
    tags_filter: ['string', 'two-pointers'],
    problem_count: 4
  },
  {
    contest_id: 'sprint-contest-1',
    title: 'Sprint Contest #1 - Quick Solve',
    description: 'Fast-paced contest with 2 problems. Test your speed and accuracy!',
    type: 'local',
    contest_type: 'sprint',
    difficulty_distribution: { easy: 1, medium: 1, hard: 0 },
    duration_minutes: 45,
    start_time: new Date('2026-02-03T16:00:00Z'),
    tags_filter: ['array'],
    problem_count: 2
  },
  {
    contest_id: 'monthly-challenge-feb-2026',
    title: 'February 2026 Challenge',
    description: 'Month-long challenge covering diverse data structures and algorithms.',
    type: 'local',
    contest_type: 'monthly',
    difficulty_distribution: { easy: 2, medium: 3, hard: 1 },
    duration_minutes: 43200, // 30 days
    start_time: new Date('2026-02-01T00:00:00Z'),
    tags_filter: null, // All topics
    problem_count: 6
  },
  {
    contest_id: 'weekly-contest-2',
    title: 'Weekly Contest #2 - Dynamic Programming Intro',
    description: 'Introduction to dynamic programming concepts with practical problems.',
    type: 'local',
    contest_type: 'weekly',
    difficulty_distribution: { easy: 2, medium: 2, hard: 0 },
    duration_minutes: 90,
    start_time: new Date('2026-02-08T10:00:00Z'),
    tags_filter: ['dynamic-programming', 'dp'],
    problem_count: 4
  },
  {
    contest_id: 'weekly-contest-3',
    title: 'Weekly Contest #3 - Tree Traversal',
    description: 'Master tree algorithms with these carefully selected problems.',
    type: 'local',
    contest_type: 'weekly',
    difficulty_distribution: { easy: 1, medium: 2, hard: 1 },
    duration_minutes: 90,
    start_time: new Date('2026-02-15T10:00:00Z'),
    tags_filter: ['tree'],
    problem_count: 4
  },
  {
    contest_id: 'sprint-contest-2',
    title: 'Sprint Contest #2 - Math Madness',
    description: 'Quick mathematical problem-solving sprint!',
    type: 'local',
    contest_type: 'sprint',
    difficulty_distribution: { easy: 1, medium: 1, hard: 0 },
    duration_minutes: 45,
    start_time: new Date('2026-02-10T16:00:00Z'),
    tags_filter: ['math'],
    problem_count: 2
  },
  {
    contest_id: 'biweekly-contest-2',
    title: 'Biweekly Contest #2 - Graph Theory',
    description: 'Explore graph algorithms and pathfinding techniques.',
    type: 'local',
    contest_type: 'biweekly',
    difficulty_distribution: { easy: 1, medium: 2, hard: 1 },
    duration_minutes: 90,
    start_time: new Date('2026-02-22T14:00:00Z'),
    tags_filter: ['graph'],
    problem_count: 4
  },
  {
    contest_id: 'weekly-contest-4',
    title: 'Weekly Contest #4 - Linked Lists',
    description: 'Master linked list manipulation and pointer techniques.',
    type: 'local',
    contest_type: 'weekly',
    difficulty_distribution: { easy: 2, medium: 2, hard: 0 },
    duration_minutes: 90,
    start_time: new Date('2026-02-22T10:00:00Z'),
    tags_filter: ['linked-list'],
    problem_count: 4
  },
  {
    contest_id: 'mega-contest-1',
    title: 'Mega Contest #1 - All Topics',
    description: 'Comprehensive contest covering all data structures and algorithms.',
    type: 'local',
    contest_type: 'special',
    difficulty_distribution: { easy: 2, medium: 4, hard: 2 },
    duration_minutes: 180, // 3 hours
    start_time: new Date('2026-03-01T10:00:00Z'),
    tags_filter: null,
    problem_count: 8
  }
];

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Select problems based on template criteria
 */
async function selectProblems(template) {
  const { difficulty_distribution, tags_filter, problem_count } = template;
  
  let selectedProblems = [];
  
  // Select easy problems
  if (difficulty_distribution.easy > 0) {
    let query = { difficulty: 'easy' };
    if (tags_filter) {
      query.tags = { $in: tags_filter };
    }
    const easyProblems = await Problem.find(query)
      .limit(difficulty_distribution.easy * 3) // Get more to choose from
      .select('_id problem_id title difficulty')
      .lean();
    
    // Randomly select
    const selected = easyProblems
      .sort(() => Math.random() - 0.5)
      .slice(0, difficulty_distribution.easy);
    selectedProblems.push(...selected);
  }
  
  // Select medium problems
  if (difficulty_distribution.medium > 0) {
    let query = { difficulty: 'medium' };
    if (tags_filter) {
      query.tags = { $in: tags_filter };
    }
    const mediumProblems = await Problem.find(query)
      .limit(difficulty_distribution.medium * 3)
      .select('_id problem_id title difficulty')
      .lean();
    
    const selected = mediumProblems
      .sort(() => Math.random() - 0.5)
      .slice(0, difficulty_distribution.medium);
    selectedProblems.push(...selected);
  }
  
  // Select hard problems
  if (difficulty_distribution.hard > 0) {
    let query = { difficulty: 'hard' };
    if (tags_filter) {
      query.tags = { $in: tags_filter };
    }
    const hardProblems = await Problem.find(query)
      .limit(difficulty_distribution.hard * 3)
      .select('_id problem_id title difficulty')
      .lean();
    
    const selected = hardProblems
      .sort(() => Math.random() - 0.5)
      .slice(0, difficulty_distribution.hard);
    selectedProblems.push(...selected);
  }
  
  // If we don't have enough problems, fill with any problems
  if (selectedProblems.length < problem_count) {
    const needed = problem_count - selectedProblems.length;
    const usedIds = selectedProblems.map(p => p._id.toString());
    
    let query = { _id: { $nin: usedIds } };
    if (tags_filter) {
      query.tags = { $in: tags_filter };
    }
    
    const fillProblems = await Problem.find(query)
      .limit(needed * 2)
      .select('_id problem_id title difficulty')
      .lean();
    
    const selected = fillProblems
      .sort(() => Math.random() - 0.5)
      .slice(0, needed);
    selectedProblems.push(...selected);
  }
  
  return selectedProblems.slice(0, problem_count);
}

/**
 * Create contest object
 */
function createContestObject(template, problems) {
  const end_time = new Date(template.start_time);
  end_time.setMinutes(end_time.getMinutes() + template.duration_minutes);
  
  // Map problems to contest format (schema expects problem_id, points, order)
  const contestProblems = problems.map((p, index) => {
    let points = 100;
    if (p.difficulty === 'medium') points = 200;
    if (p.difficulty === 'hard') points = 300;
    
    return {
      problem_id: p.problem_id, // Use problem_id string, not ObjectId
      order: index + 1,
      points
    };
  });
  
  // Determine status based on current date
  const now = new Date();
  let status = 'upcoming';
  if (now >= template.start_time && now < end_time) {
    status = 'active';
  } else if (now >= end_time) {
    status = 'completed';
  }
  
  return {
    contest_id: template.contest_id,
    title: template.title,
    description: template.description,
    type: template.type, // 'local' or 'global'
    status,
    start_time: template.start_time,
    end_time: end_time,
    duration_minutes: template.duration_minutes,
    problems: contestProblems,
    participants: [], // Empty array initially
    source: {
      origin: 'manual', // Required field
      created_by: null
    },
    visibility: 'public'
  };
}

/**
 * Generate prize structure based on contest type
 */
function generatePrizes(type) {
  const prizes = {
    weekly: [
      { rank: 1, reward: '$100 Gift Card', description: 'First Place' },
      { rank: 2, reward: '$50 Gift Card', description: 'Second Place' },
      { rank: 3, reward: '$25 Gift Card', description: 'Third Place' }
    ],
    biweekly: [
      { rank: 1, reward: '$200 Gift Card', description: 'First Place' },
      { rank: 2, reward: '$100 Gift Card', description: 'Second Place' },
      { rank: 3, reward: '$50 Gift Card', description: 'Third Place' }
    ],
    monthly: [
      { rank: 1, reward: '$500 Cash Prize', description: 'First Place' },
      { rank: 2, reward: '$300 Cash Prize', description: 'Second Place' },
      { rank: 3, reward: '$200 Cash Prize', description: 'Third Place' }
    ],
    special: [
      { rank: 1, reward: '$1000 Cash Prize + Trophy', description: 'Champion' },
      { rank: 2, reward: '$500 Cash Prize', description: 'Runner Up' },
      { rank: 3, reward: '$250 Cash Prize', description: 'Third Place' }
    ],
    sprint: []
  };
  
  return prizes[type] || [];
}

// ============================================================================
// SEED FUNCTION
// ============================================================================

async function seedContests() {
  try {
    console.log('🏆 Seeding Contests...\n');
    
    // Connect to MongoDB
    await mongoose.connect(
      process.env.MONGODB_URI || 'mongodb://localhost:27017/coding-platform'
    );
    console.log('✓ Connected to MongoDB\n');
    
    // Check if we have problems
    const problemCount = await Problem.countDocuments();
    if (problemCount === 0) {
      console.log('❌ No problems found! Run seed-50-problems.js first.');
      process.exit(1);
    }
    console.log(`✓ Found ${problemCount} problems\n`);
    
    // Clear existing contests (optional)
    const deleted = await Contest.deleteMany({});
    console.log(`✓ Cleared ${deleted.deletedCount} existing contests\n`);
    
    // Create contests
    console.log('📦 Creating contests...\n');
    
    let successCount = 0;
    let errorCount = 0;
    
    for (const template of CONTEST_TEMPLATES) {
      try {
        // Select problems
        const problems = await selectProblems(template);
        
        if (problems.length === 0) {
          console.log(`  ⚠ ${template.contest_id}: No matching problems found, skipping`);
          errorCount++;
          continue;
        }
        
        // Create contest
        const contest = createContestObject(template, problems);
        await Contest.create(contest);
        
        successCount++;
        const problemTitles = problems.map(p => p.title).join(', ');
        console.log(`  ✓ ${template.contest_id}`);
        console.log(`    Problems (${problems.length}): ${problemTitles}`);
        console.log(`    Start: ${template.start_time.toLocaleDateString()}`);
        console.log('');
      } catch (error) {
        errorCount++;
        console.log(`  ✗ ${template.contest_id}: ${error.message}\n`);
      }
    }
    
    // Summary
    console.log('📊 Summary:');
    console.log(`  Success: ${successCount}`);
    console.log(`  Failed: ${errorCount}`);
    console.log(`  Total: ${CONTEST_TEMPLATES.length}`);
    
    // Show contest types
    const upcoming = await Contest.countDocuments({ status: 'upcoming' });
    const past = await Contest.countDocuments({ status: 'past' });
    const completed = await Contest.countDocuments({ status: 'completed' });
    
    console.log('\n🎯 Contest Status:');
    console.log(`  Upcoming: ${upcoming}`);
    console.log(`  Active: 0`);
    console.log(`  Completed: ${completed}`);
    
    console.log('\n✅ Contests seeded successfully!');
    
  } catch (error) {
    console.error('❌ Seed failed:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('\n✓ Disconnected from MongoDB');
  }
}

// ============================================================================
// RUN
// ============================================================================

if (require.main === module) {
  seedContests()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}

module.exports = { seedContests, CONTEST_TEMPLATES };
