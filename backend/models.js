/**
 * MongoDB Schema Models
 * 
 * Production-grade schemas with validation, indexes, and middleware.
 * Using Mongoose for schema definition and validation.
 * 
 * Architecture:
 * - Rich validation rules (prevents bad data at DB level)
 * - Strategic indexes (optimizes query performance)
 * - Virtual fields (computed properties)
 * - Middleware hooks (automatic timestamp updates, cache invalidation)
 */

const mongoose = require('mongoose');
const { Schema } = mongoose;

// ============================================================================
// PROBLEM SCHEMA
// ============================================================================

/**
 * WHY THIS STRUCTURE?
 * 
 * 1. Embedded Test Cases: Single query retrieval, atomic updates
 * 2. Rich Metadata: Powers test generation and recommendations
 * 3. Denormalized Frequency: Fast reads (updated weekly by batch job)
 * 4. Flexible Constraints: Different problem types need different structures
 */

const ExampleSchema = new Schema({
  input: { type: String, required: true },
  output: { type: String, required: true },
  explanation: String
}, { _id: false });

const ConstraintsSchema = new Schema({
  // Flexible schema - allows any constraint structure
  // Array problems might have: array_length, value_range
  // Graph problems might have: nodes, edges, directed, weighted
}, { strict: false, _id: false });

const FunctionParameterSchema = new Schema({
  name: { type: String, required: true },
  type: { type: String, required: true }  // "array<int>", "string", etc.
}, { _id: false });

const TestCaseSchema = new Schema({
  id: { 
    type: String, 
    required: true,
    match: /^[a-z0-9-]+$/  // Slug format
  },
  input: { 
    type: Schema.Types.Mixed,  // Can be array, object, primitive
    required: true 
  },
  output: { 
    type: Schema.Types.Mixed, 
    required: true 
  },
  explanation: String,
  category: { 
    type: String, 
    enum: ['sanity', 'edge', 'trap', 'stress', 'performance', 'corner', 'boundary', 'large_input', 'random'],
    required: true 
  },
  difficulty_level: {
    type: Number,
    min: 1,
    max: 10,
    default: 5
  },
  execution_time_limit: {
    type: Number,  // milliseconds
    default: 2000
  },
  memory_limit: {
    type: Number,  // MB
    default: 256
  },
  breaks: [String]  // Descriptions of what wrong solutions this catches
}, { _id: false });

const FrequencyCompanySchema = new Schema({
  count: { type: Number, min: 0, required: true },
  last_asked: { type: String, match: /^\d{4}-\d{2}$/ }  // YYYY-MM format
}, { _id: false });

const ProblemSchema = new Schema({
  // ========== IDENTITY ==========
  problem_id: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    match: /^[a-z0-9-]+$/,  // Slug: "two-sum", "longest-palindrome"
    index: true             // CRITICAL: Primary access pattern
  },
  
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },
  
  difficulty: {
    type: String,
    required: true,
    enum: ['easy', 'medium', 'hard'],
    index: true             // For filtering by difficulty
  },
  
  // ========== CONTENT ==========
  description: {
    text: { 
      type: String, 
      required: true,
      maxlength: 10000  // Reasonable limit
    },
    html: { 
      type: String, 
      required: true,
      maxlength: 20000  // HTML is larger than text
    },
    examples: [ExampleSchema]
  },
  
  // ========== METADATA (Critical for test generation) ==========
  metadata: {
    type: {
      type: String,
      required: true,
      enum: ['array', 'string', 'linked-list', 'tree', 'graph', 'dp', 
             'greedy', 'backtracking', 'binary-search', 'math', 'bit-manipulation',
             'two-pointer', 'sliding-window', 'heap', 'trie', 'union-find'],
      index: true  // For problem categorization queries
    },
    
    subtypes: [{
      type: String,
      enum: ['hash-table', 'sorting', 'stack', 'queue', 'dfs', 'bfs',
             'dijkstra', 'topological-sort', 'memoization', 'tabulation',
             'two-pointer', 'sliding-window', 'greedy', 'backtracking']
    }],
    
    constraints: {
      type: ConstraintsSchema,
      required: true  // CRITICAL: Test generation needs this
    },
    
    expected_time_complexity: {
      type: String,
      match: /^O\(.+\)$/  // Must be Big-O notation: "O(n)", "O(n log n)"
    },
    
    expected_space_complexity: {
      type: String,
      match: /^O\(.+\)$/
    },
    
    function_signature: {
      name: { type: String, required: true },
      parameters: [FunctionParameterSchema],
      return_type: { type: String, required: true }
    }
  },
  
  // ========== TEST CASES (Embedded for atomicity) ==========
  test_cases: {
    generation_strategy: {
      method: {
        type: String,
        enum: ['rule-based', 'llm-assisted', 'hybrid', 'manual', 'comprehensive'],
        required: true
      },
      rules_applied: [String],
      llm_model: String,  // "gpt-4-mini" if LLM used, null otherwise
      generated_at: Date,
      total_generated: {
        type: Number,
        default: 0
      }
    },
    
    visible: {
      type: [TestCaseSchema],
      validate: {
        validator: function(v) {
          return v.length >= 3 && v.length <= 5;  // 3-5 visible tests
        },
        message: 'Must have 3-5 visible tests'
      }
    },
    
    hidden: {
      type: [TestCaseSchema],
      validate: {
        validator: function(v) {
          return v.length >= 50;  // At least 50 hidden tests
        },
        message: 'Must have at least 50 hidden tests for proper evaluation'
      }
    },
    
    // New: Edge cases - boundary and corner cases
    edge_cases: {
      type: [TestCaseSchema],
      default: []
    },
    
    // New: Performance tests - large inputs, stress tests
    performance_tests: {
      type: [TestCaseSchema],
      default: []
    },
    
    // Statistics
    stats: {
      total_count: { type: Number, default: 0 },
      by_category: {
        type: Map,
        of: Number,
        default: new Map()
      },
      avg_execution_time: { type: Number, default: 0 },
      max_memory_used: { type: Number, default: 0 }
    }
  },
  
  // ========== INTERVIEW INTELLIGENCE ==========
  frequency: {
    companies: {
      type: Map,
      of: FrequencyCompanySchema,
      default: new Map()
    },
    
    score: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
      index: -1  // Descending index for "most frequent" queries
    },
    
    contests: [{
      name: String,
      date: Date
    }]
  },
  
  // ========== TAGS & CATEGORIZATION ==========
  tags: {
    type: [String],
    validate: {
      validator: function(v) {
        return v.length > 0;  // At least one tag
      },
      message: 'Must have at least one tag'
    },
    index: true  // For tag-based filtering
  },
  
  topics: [String],  // Higher-level grouping
  
  // ========== COMPANY TAGS (NEW) ==========
  company_tags: [{
    type: String,
    enum: ['Google', 'Meta', 'Amazon', 'Microsoft', 'Apple', 'Netflix', 'Tesla', 
           'Uber', 'Lyft', 'Airbnb', 'Twitter', 'LinkedIn', 'Salesforce', 
           'Oracle', 'Adobe', 'Intel', 'NVIDIA', 'Bloomberg', 'Goldman Sachs', 
           'JPMorgan', 'Morgan Stanley', 'Citadel', 'Two Sigma', 'Jane Street',
           'D.E. Shaw', 'Stripe', 'Square', 'PayPal', 'Snap', 'Pinterest',
           'Reddit', 'TikTok', 'Spotify', 'Dropbox', 'Slack', 'Zoom',
           'Atlassian', 'ServiceNow', 'Snowflake', 'Databricks', 'Other']
  }],
  
  // ========== PROBLEM PATTERNS (NEW) ==========
  patterns: [{
    type: String,
    enum: ['Two Pointers', 'Sliding Window', 'Binary Search', 'Fast & Slow Pointers',
           'Merge Intervals', 'Cyclic Sort', 'In-place Reversal of LinkedList',
           'Tree BFS', 'Tree DFS', 'Graph BFS', 'Graph DFS', 'Topological Sort',
           'Dynamic Programming', 'Backtracking', 'Divide and Conquer',
           'Greedy', 'Heap/Priority Queue', 'Trie', 'Union Find', 'Bit Manipulation',
           'Monotonic Stack', 'Prefix Sum', 'Hash Table', 'Matrix Traversal',
           'Reservoir Sampling', 'Bucket Sort', 'Counting Sort', 'Other']
  }],
  
  similar_problems: [{
    problem_id: String,
    similarity: { type: Number, min: 0, max: 1 }  // Cosine similarity
  }],
  
  // ========== STATISTICS ==========
  stats: {
    total_submissions: { type: Number, default: 0, min: 0 },
    accepted_submissions: { type: Number, default: 0, min: 0 },
    acceptance_rate: { type: Number, default: 0, min: 0, max: 100 },
    avg_solve_time_minutes: { type: Number, default: 0, min: 0 },
    user_difficulty_rating: { type: Number, min: 1, max: 5 }
  },
  
  // ========== HINTS & SOLUTIONS ==========
  hints: {
    type: [String],
    default: [],
    validate: {
      validator: function(v) {
        return v.length <= 10;  // Max 10 hints
      },
      message: 'Cannot have more than 10 hints'
    }
  },
  
  solution: {
    approach: { type: String, default: '' },
    complexity: {
      time: { type: String, default: '' },
      space: { type: String, default: '' }
    },
    code: {
      python: { type: String, default: '' },
      java: { type: String, default: '' },
      cpp: { type: String, default: '' }
    }
  },
  
  // ========== SOURCE & LEGAL ==========
  source: {
    origin: { type: String, required: true },  // "leetcode-weekly-contest-250"
    scraped_at: { type: Date, required: true },
    url: String,
    license: { 
      type: String, 
      default: 'read-only-educational' 
    }
  }
}, {
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  // Enable optimistic concurrency control
  optimisticConcurrency: true
});

// ========== INDEXES ==========

// Compound index for filtered searches
// Example: Find medium array problems with high frequency
ProblemSchema.index({ 
  'metadata.type': 1, 
  difficulty: 1, 
  'frequency.score': -1 
});

// Text index for search functionality
ProblemSchema.index({ 
  title: 'text', 
  'description.text': 'text',
  tags: 'text'
});

// ========== VIRTUAL FIELDS ==========

/**
 * Calculate total test count dynamically
 * Usage: problem.total_tests
 */
ProblemSchema.virtual('total_tests').get(function() {
  const visible = this.test_cases?.visible?.length || 0;
  const hidden = this.test_cases?.hidden?.length || 0;
  return visible + hidden;
});

/**
 * Get frequency rank (based on score percentile)
 * Returns: "top-1%", "top-10%", "common", "rare"
 */
ProblemSchema.virtual('frequency_rank').get(function() {
  const score = this.frequency?.score || 0;
  if (score >= 90) return 'top-1%';
  if (score >= 70) return 'top-10%';
  if (score >= 40) return 'common';
  return 'rare';
});

// ========== MIDDLEWARE ==========

/**
 * Pre-save hook: Validate test case IDs are unique
 */
ProblemSchema.pre('save', function(next) {
  const allTestIds = [
    ...this.test_cases.visible.map(t => t.id),
    ...this.test_cases.hidden.map(t => t.id)
  ];
  
  const uniqueIds = new Set(allTestIds);
  if (uniqueIds.size !== allTestIds.length) {
    next(new Error('Duplicate test case IDs detected'));
  } else {
    next();
  }
});

/**
 * Pre-save hook: Update acceptance rate when stats change
 */
ProblemSchema.pre('save', function(next) {
  if (this.stats.total_submissions > 0) {
    this.stats.acceptance_rate = Math.round(
      (this.stats.accepted_submissions / this.stats.total_submissions) * 100
    );
  }
  next();
});

// ========== METHODS ==========

/**
 * Get only visible test cases (for student view)
 */
ProblemSchema.methods.getVisibleTests = function() {
  return this.test_cases.visible;
};

/**
 * Get hidden test count (don't reveal actual tests)
 */
ProblemSchema.methods.getHiddenTestCount = function() {
  return this.test_cases.hidden.length;
};

/**
 * Get top companies asking this problem
 */
ProblemSchema.methods.getTopCompanies = function(limit = 5) {
  if (!this.frequency.companies) return [];
  
  return Array.from(this.frequency.companies.entries())
    .map(([company, data]) => ({ company, ...data }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
};

// ============================================================================
// USER SCHEMA
// ============================================================================

/**
 * WHY THIS STRUCTURE?
 * 
 * 1. Denormalized Progress: Dashboard needs instant stats (no aggregation)
 * 2. Embedded Solved Problems: Quick "solved" badge checks
 * 3. Category Performance: Powers weak area detection
 */

const ProgressCategorySchema = new Schema({
  attempted: { type: Number, default: 0, min: 0 },
  solved: { type: Number, default: 0, min: 0 },
  acceptance: { type: Number, default: 0, min: 0, max: 100 }
}, { _id: false });

const SolvedProblemSchema = new Schema({
  problem_id: { type: String, required: true },
  solved_at: { type: Date, required: true },
  attempts_before_solve: { type: Number, min: 1, required: true },
  time_spent_minutes: { type: Number, min: 0 }
}, { _id: false });

const UserSchema = new Schema({
  // ========== IDENTITY ==========
  username: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    minlength: 3,
    maxlength: 30,
    match: /^[a-z0-9_-]+$/,
    index: true
  },
  
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,  // Basic email validation
    index: true
  },
  
  password_hash: {
    type: String,
    required: true,
    select: false  // NEVER return password in queries by default
  },
  
  // ========== PROFILE ==========
  profile: {
    full_name: { type: String, maxlength: 100 },
    avatar_url: { type: String, maxlength: 500 },
    bio: { type: String, maxlength: 500 },
    
    target_companies: [String],
    target_role: String,
    interview_date: Date
  },
  
  // ========== PROGRESS (Denormalized for speed) ==========
  progress: {
    total_solved: { type: Number, default: 0, min: 0, index: -1 },  // Leaderboard
    easy_solved: { type: Number, default: 0, min: 0 },
    medium_solved: { type: Number, default: 0, min: 0 },
    hard_solved: { type: Number, default: 0, min: 0 },
    
    current_streak: { type: Number, default: 0, min: 0 },
    longest_streak: { type: Number, default: 0, min: 0 },
    last_activity_date: Date,
    
    by_category: {
      type: Map,
      of: ProgressCategorySchema,
      default: new Map()
    },
    
    weak_areas: [String],  // Updated by analytics engine
    strong_areas: [String]
  },
  
  // ========== SOLVED PROBLEMS (Denormalized list) ==========
  solved_problems: {
    type: [SolvedProblemSchema],
    validate: {
      validator: function(v) {
        return v.length <= 5000;  // Prevent unbounded growth
      },
      message: 'Solved problems list too large (max 5000)'
    }
  },
  
  // ========== PREFERENCES ==========
  settings: {
    theme: { 
      type: String, 
      enum: ['light', 'dark', 'auto'], 
      default: 'dark' 
    },
    editor_font_size: { 
      type: Number, 
      min: 10, 
      max: 24, 
      default: 14 
    },
    editor_tab_size: { 
      type: Number, 
      enum: [2, 4], 
      default: 2 
    },
    preferred_language: { 
      type: String, 
      enum: ['python', 'java', 'cpp', 'javascript'], 
      default: 'python' 
    }
  },
  
  // ========== SUBSCRIPTION ==========
  subscription: {
    tier: { 
      type: String, 
      enum: ['free', 'premium', 'enterprise'], 
      default: 'free' 
    },
    started_at: Date,
    expires_at: Date
  },
  
  // ========== GAMIFICATION (NEW) ==========
  gamification: {
    xp: { type: Number, default: 0, min: 0 },
    level: { type: Number, default: 1, min: 1, max: 100 },
    
    badges: [{
      badge_id: String,
      name: String,
      description: String,
      icon_url: String,
      earned_at: Date,
      rarity: { type: String, enum: ['common', 'rare', 'epic', 'legendary'] }
    }],
    
    achievements: [{
      achievement_id: String,
      name: String,
      progress: { current: Number, target: Number },
      completed: Boolean,
      completed_at: Date
    }],
    
    title: { 
      type: String, 
      enum: ['Newbie', 'Pupil', 'Specialist', 'Expert', 'Candidate Master', 'Master', 'Grandmaster', 'Legendary Grandmaster'],
      default: 'Newbie'
    },
    
    daily_challenge_streak: { type: Number, default: 0 },
    last_daily_challenge: Date
  },
  
  // ========== SOCIAL (NEW) ==========
  social: {
    followers: [{
      user_id: { type: Schema.Types.ObjectId, ref: 'User' },
      followed_at: Date
    }],
    
    following: [{
      user_id: { type: Schema.Types.ObjectId, ref: 'User' },
      followed_at: Date
    }],
    
    follower_count: { type: Number, default: 0, min: 0 },
    following_count: { type: Number, default: 0, min: 0 },
    
    reputation: { type: Number, default: 0, min: 0 },
    
    social_links: {
      github: String,
      linkedin: String,
      twitter: String,
      website: String
    }
  },
  
  // ========== STATISTICS (NEW) ==========
  stats: {
    total_submissions: { type: Number, default: 0 },
    total_time_spent_minutes: { type: Number, default: 0 },
    avg_attempts_per_problem: { type: Number, default: 0 },
    
    contest_rating: { type: Number, default: 1500 },
    contest_participated: { type: Number, default: 0 },
    contest_won: { type: Number, default: 0 },
    
    contributions: {
      discussions_created: { type: Number, default: 0 },
      solutions_shared: { type: Number, default: 0 },
      comments_posted: { type: Number, default: 0 }
    }
  },
  
  // ========== SECURITY ==========
  // Track login attempts for rate limiting
  login_attempts: {
    count: { type: Number, default: 0 },
    last_attempt: Date,
    locked_until: Date
  },
  
  // ========== ADMIN FIELDS ==========
  role: {
    type: String,
    enum: ['user', 'moderator', 'admin'],
    default: 'user'
  }
}, {
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
});

// ========== INDEXES ==========

// Compound index for leaderboard queries
UserSchema.index({ 'progress.total_solved': -1, username: 1 });

// ========== METHODS ==========

/**
 * Check if user has solved a specific problem
 */
UserSchema.methods.hasSolved = function(problemId) {
  return this.solved_problems.some(p => p.problem_id === problemId);
};

/**
 * Get user's rank based on total solved
 * NOTE: This is a placeholder - actual rank requires DB query
 */
UserSchema.methods.getApproximateRank = async function() {
  const User = this.constructor;
  return await User.countDocuments({ 
    'progress.total_solved': { $gt: this.progress.total_solved } 
  }) + 1;
};

/**
 * Update streak when user solves a problem
 */
UserSchema.methods.updateStreak = function() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const lastActivity = this.progress.last_activity_date 
    ? new Date(this.progress.last_activity_date) 
    : null;
  
  if (lastActivity) {
    lastActivity.setHours(0, 0, 0, 0);
    const daysDiff = Math.floor((today - lastActivity) / (1000 * 60 * 60 * 24));
    
    if (daysDiff === 0) {
      // Same day, no change to streak
      return;
    } else if (daysDiff === 1) {
      // Consecutive day, increment streak
      this.progress.current_streak += 1;
    } else {
      // Streak broken, reset to 1
      this.progress.current_streak = 1;
    }
  } else {
    // First activity
    this.progress.current_streak = 1;
  }
  
  // Update longest streak if needed
  if (this.progress.current_streak > this.progress.longest_streak) {
    this.progress.longest_streak = this.progress.current_streak;
  }
  
  this.progress.last_activity_date = today;
};

// ============================================================================
// SUBMISSION SCHEMA
// ============================================================================

/**
 * WHY THIS STRUCTURE?
 * 
 * 1. Separate Collection: High volume, time-series data
 * 2. Minimal Storage: Don't store full test results (expensive)
 * 3. Indexed for Common Queries: User history, problem stats
 */

const VisibleResultSchema = new Schema({
  test_id: { type: String, required: true },
  passed: { type: Boolean, required: true },
  time_ms: { type: Number, min: 0 },
  memory_mb: { type: Number, min: 0 }
}, { _id: false });

const SubmissionSchema = new Schema({
  // ========== RELATIONSHIPS ==========
  user_id: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: false,
    index: true  // For user's submission history
  },
  
  problem_id: {
    type: String,
    required: true,
    index: true  // For problem statistics
  },
  
  // ========== SUBMISSION DATA ==========
  code: {
    type: String,
    required: true,
    maxlength: 10000  // Prevent massive submissions
  },
  
  language: {
    type: String,
    required: true,
    enum: ['python', 'java', 'cpp', 'javascript']
  },
  
  // ========== EXECUTION RESULTS ==========
  verdict: {
    type: String,
    required: true,
    enum: ['ACCEPTED', 'WRONG_ANSWER', 'TIME_LIMIT_EXCEEDED', 
           'MEMORY_LIMIT_EXCEEDED', 'RUNTIME_ERROR', 'COMPILATION_ERROR', 'SYSTEM_ERROR'],
    index: true  // For acceptance rate calculations
  },
  
  visible_results: [VisibleResultSchema],
  
  hidden_summary: {
    total: { type: Number, required: false, min: 0, default: 0 },
    passed: { type: Number, required: false, min: 0, default: 0 },
    failed: { type: Number, required: false, min: 0, default: 0 }
  },
  
  execution_stats: {
    max_time_ms: { type: Number, min: 0 },
    max_memory_mb: { type: Number, min: 0 },
    total_time_ms: { type: Number, min: 0 }
  },
  
  // ========== METADATA ==========
  submitted_at: {
    type: Date,
    default: Date.now,
    index: -1  // For recent submissions queries
  },
  
  attempt_number: { type: Number, min: 1, required: false, default: 1 },
  time_spent_seconds: { type: Number, min: 0 }
});

// ========== INDEXES ==========

// Compound index for user's submission history (most common query)
SubmissionSchema.index({ user_id: 1, submitted_at: -1 });

// Compound index for problem leaderboard (fastest solutions)
SubmissionSchema.index({ 
  problem_id: 1, 
  verdict: 1, 
  'execution_stats.total_time_ms': 1 
});

// TTL index: Auto-delete submissions older than 3 years
SubmissionSchema.index(
  { submitted_at: 1 }, 
  { expireAfterSeconds: 94608000 }  // 3 years in seconds
);

// ========== METHODS ==========

/**
 * Check if this submission passed all tests
 */
SubmissionSchema.methods.isFullyAccepted = function() {
  return this.verdict === 'ACCEPTED' && 
         this.hidden_summary.failed === 0;
};

// ============================================================================
// ANALYTICS SCHEMA (Pre-aggregated)
// ============================================================================

/**
 * WHY THIS SCHEMA?
 * 
 * Daily batch jobs pre-compute expensive aggregations.
 * Dashboard reads from here instead of scanning millions of submissions.
 */

const ProblemStatsSchema = new Schema({
  problem_id: String,
  submissions: Number,
  accepted: Number,
  acceptance_rate: Number,
  avg_time_ms: Number,
  common_errors: [{
    category: String,
    frequency: Number
  }]
}, { _id: false });

const AnalyticsSchema = new Schema({
  date: {
    type: Date,
    required: true,
    unique: true,  // One document per day
    index: -1
  },
  
  global: {
    total_submissions: { type: Number, default: 0 },
    unique_users: { type: Number, default: 0 },
    acceptance_rate: { type: Number, default: 0 }
  },
  
  problems: [ProblemStatsSchema],
  
  trending: [{
    problem_id: String,
    spike_ratio: Number  // 2.5 = 2.5× normal traffic
  }]
}, {
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
});

// ============================================================================
// CONTEST SCHEMA
// ============================================================================

/**
 * Contest Schema
 * 
 * Supports both global (scraped from LeetCode) and local (admin-created) contests
 */

const ContestProblemSchema = new Schema({
  problem_id: { type: String, required: true },
  points: { type: Number, default: 100 },
  order: { type: Number, required: true }
}, { _id: false });

const ContestSchema = new Schema({
  contest_id: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  
  title: {
    type: String,
    required: true
  },
  
  description: {
    type: String,
    default: ''
  },
  
  type: {
    type: String,
    enum: ['global', 'local'],
    required: true,
    index: true
  },
  
  status: {
    type: String,
    enum: ['upcoming', 'active', 'completed'],
    default: 'upcoming',
    index: true
  },
  
  start_time: {
    type: Date,
    required: true,
    index: true
  },
  
  end_time: {
    type: Date,
    required: true
  },
  
  duration_minutes: {
    type: Number,
    required: true
  },
  
  problems: [ContestProblemSchema],
  
  participants: [{
    user_id: { type: Schema.Types.ObjectId, ref: 'User' },
    rank: Number,
    score: Number,
    finish_time: Date
  }],
  
  source: {
    origin: {
      type: String,
      enum: ['leetcode', 'codeforces', 'codechef', 'manual'],
      required: true
    },
    url: String,
    scraped_at: Date,
    created_by: { type: Schema.Types.ObjectId, ref: 'User' }
  },
  
  visibility: {
    type: String,
    enum: ['public', 'private'],
    default: 'public'
  }
  
}, {
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
});

// Indexes
ContestSchema.index({ type: 1, status: 1 });
ContestSchema.index({ start_time: -1 });

// ============================================================================
// DISCUSSION/COMMENT SCHEMA
// ============================================================================

/**
 * Discussion Schema
 * 
 * For comments and discussions on problems
 */

const CommentReplySchema = new Schema({
  user_id: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  content: {
    type: String,
    required: true,
    maxlength: 2000
  },
  upvotes: [{
    type: Schema.Types.ObjectId,
    ref: 'User'
  }],
  created_at: {
    type: Date,
    default: Date.now
  }
}, { _id: true });

const DiscussionSchema = new Schema({
  problem_id: {
    type: String,
    required: true,
    index: true
  },
  
  user_id: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  title: {
    type: String,
    required: true,
    maxlength: 200
  },
  
  content: {
    type: String,
    required: true,
    maxlength: 5000
  },
  
  type: {
    type: String,
    enum: ['question', 'solution', 'tip', 'bug'],
    default: 'question'
  },
  
  upvotes: [{
    type: Schema.Types.ObjectId,
    ref: 'User'
  }],
  
  replies: [CommentReplySchema],
  
  is_pinned: {
    type: Boolean,
    default: false
  },
  
  is_solved: {
    type: Boolean,
    default: false
  }
  
}, {
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
});

// Indexes
DiscussionSchema.index({ problem_id: 1, created_at: -1 });
DiscussionSchema.index({ user_id: 1 });

// ============================================================================
// ACTIVITY FEED SCHEMA (NEW)
// ============================================================================

/**
 * Track user activities for social feed
 */
const ActivitySchema = new Schema({
  user_id: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  activity_type: {
    type: String,
    required: true,
    enum: ['solved_problem', 'started_contest', 'finished_contest', 'earned_badge',
           'reached_level', 'reached_streak', 'posted_solution', 'upvoted_solution',
           'created_discussion', 'followed_user'],
    index: true
  },
  
  metadata: {
    problem_id: String,
    problem_title: String,
    contest_id: String,
    contest_name: String,
    badge_name: String,
    level: Number,
    streak: Number,
    followed_user_id: Schema.Types.ObjectId
  },
  
  is_public: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: { createdAt: 'created_at' }
});

// Index for feed queries (followers' activities)
ActivitySchema.index({ user_id: 1, created_at: -1 });
ActivitySchema.index({ created_at: -1 });

// ========== EXPORT MODELS ==========

module.exports = {
  Problem: mongoose.model('Problem', ProblemSchema),
  User: mongoose.model('User', UserSchema),
  Submission: mongoose.model('Submission', SubmissionSchema),
  DailyAnalytics: mongoose.model('DailyAnalytics', AnalyticsSchema),
  Contest: mongoose.model('Contest', ContestSchema),
  Discussion: mongoose.model('Discussion', DiscussionSchema),
  Activity: mongoose.model('Activity', ActivitySchema)
};
