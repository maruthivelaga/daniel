/**
 * PROBLEM UNDERSTANDING ENGINE
 * 
 * Purpose: Convert natural language problem descriptions into structured metadata
 * 
 * WHY THIS MATTERS:
 * This is the FOUNDATION of intelligent test generation. Without understanding
 * what type of problem we're dealing with, we can't generate meaningful tests.
 * 
 * WHAT IT DOES:
 * - Analyzes problem description (NL text)
 * - Identifies problem category (array, graph, DP, etc.)
 * - Infers expected time/space complexity
 * - Extracts function signature
 * - Detects problem patterns
 * 
 * HOW COMPETITIVE PROGRAMMERS THINK:
 * When you see a problem, you ask:
 * 1. What data structure? (array, tree, graph)
 * 2. What algorithm pattern? (two-pointer, sliding window, DP)
 * 3. What's the constraint? (n <= 10^4 suggests O(n log n) max)
 * 4. What are edge cases? (empty input, duplicates, negatives)
 * 
 * This engine replicates that thinking process.
 */

const logger = require('../utils/logger');

class ProblemUnderstandingEngine {
  constructor() {
    // ========== PROBLEM TYPE PATTERNS ==========
    /**
     * These patterns help classify problems into categories.
     * Each category has different test generation strategies.
     */
    this.typePatterns = {
      // Array problems
      array: {
        keywords: ['array', 'list', 'subarray', 'subsequence', 'interval', 'range'],
        tags: ['array', 'two-pointer', 'sliding-window', 'prefix-sum'],
        complexity_hints: {
          'O(n)': ['single pass', 'one pass', 'hash', 'map'],
          'O(n log n)': ['sort', 'binary search', 'divide and conquer'],
          'O(n²)': ['nested loop', 'all pairs', 'brute force']
        }
      },
      
      // String problems
      string: {
        keywords: ['string', 'substring', 'character', 'word', 'palindrome', 'anagram'],
        tags: ['string', 'string-matching', 'trie'],
        complexity_hints: {
          'O(n)': ['hash', 'two pointer', 'single scan'],
          'O(n²)': ['nested', 'all substrings']
        }
      },
      
      // Linked List problems
      'linked-list': {
        keywords: ['linked list', 'node', 'next pointer', 'head', 'tail'],
        tags: ['linked-list', 'two-pointer'],
        complexity_hints: {
          'O(n)': ['single pass', 'traverse'],
          'O(1)': ['constant space', 'in-place']
        }
      },
      
      // Tree problems
      tree: {
        keywords: ['tree', 'root', 'leaf', 'parent', 'child', 'ancestor', 'binary tree', 'bst'],
        tags: ['tree', 'binary-tree', 'dfs', 'bfs'],
        complexity_hints: {
          'O(n)': ['traverse', 'dfs', 'bfs'],
          'O(log n)': ['binary search tree', 'balanced tree']
        }
      },
      
      // Graph problems
      graph: {
        keywords: ['graph', 'node', 'edge', 'vertex', 'connected', 'path', 'cycle', 'directed', 'undirected'],
        tags: ['graph', 'dfs', 'bfs', 'topological-sort', 'union-find', 'shortest-path'],
        complexity_hints: {
          'O(V + E)': ['dfs', 'bfs', 'topological'],
          'O(E log V)': ['dijkstra', 'prim', 'kruskal']
        }
      },
      
      // Dynamic Programming
      dp: {
        keywords: ['optimal', 'maximum', 'minimum', 'count ways', 'dp', 'memoization', 
                   'overlapping subproblems', 'optimal substructure'],
        tags: ['dynamic-programming', 'memoization'],
        complexity_hints: {
          'O(n)': ['1d dp', 'linear'],
          'O(n²)': ['2d dp', 'matrix'],
          'O(2^n)': ['subset', 'exponential']
        }
      },
      
      // Greedy
      greedy: {
        keywords: ['greedy', 'interval', 'scheduling', 'maximize', 'minimize', 'local optimal'],
        tags: ['greedy', 'sorting'],
        complexity_hints: {
          'O(n log n)': ['sort first', 'priority queue']
        }
      },
      
      // Backtracking
      backtracking: {
        keywords: ['backtrack', 'permutation', 'combination', 'generate all', 'explore all'],
        tags: ['backtracking', 'recursion'],
        complexity_hints: {
          'O(2^n)': ['all subsets', 'all combinations'],
          'O(n!)': ['all permutations']
        }
      },
      
      // Binary Search
      'binary-search': {
        keywords: ['binary search', 'sorted', 'monotonic', 'search'],
        tags: ['binary-search'],
        complexity_hints: {
          'O(log n)': ['binary search', 'divide by 2']
        }
      }
    };
    
    // ========== COMPLEXITY INFERENCE RULES ==========
    /**
     * Infer time complexity from constraint sizes
     * 
     * WHY THIS MATTERS:
     * If n <= 10, O(n!) is fine (factorial)
     * If n <= 20, O(2^n) is fine (exponential)
     * If n <= 1000, O(n²) is fine (quadratic)
     * If n <= 10^5, O(n log n) is max (sort)
     * If n <= 10^6, O(n) is max (linear)
     */
    this.complexityThresholds = [
      { maxN: 10, complexity: 'O(n!)' },
      { maxN: 20, complexity: 'O(2^n)' },
      { maxN: 100, complexity: 'O(n³)' },
      { maxN: 1000, complexity: 'O(n²)' },
      { maxN: 10000, complexity: 'O(n log n)' },
      { maxN: 100000, complexity: 'O(n log n)' },
      { maxN: 1000000, complexity: 'O(n)' },
      { maxN: Infinity, complexity: 'O(log n)' }
    ];
  }
  
  /**
   * Main analysis method
   * 
   * @param {Object} problem - Problem object from database
   * @returns {Object} - Enhanced metadata
   */
  analyze(problem) {
    logger.debug('Analyzing problem', { problem_id: problem.problem_id });
    
    const description = problem.description.text.toLowerCase();
    const tags = problem.tags || [];
    const constraints = problem.metadata.constraints || {};
    
    // Step 1: Detect problem type
    const type = this.detectProblemType(description, tags);
    
    // Step 2: Identify subtypes/patterns
    const subtypes = this.identifyPatterns(description, tags, type);
    
    // Step 3: Infer complexity expectations
    const { timeComplexity, spaceComplexity } = this.inferComplexity(
      description, 
      constraints, 
      type
    );
    
    // Step 4: Extract function signature
    const functionSignature = this.extractFunctionSignature(
      problem.description.text,
      problem.title
    );
    
    // Step 5: Identify common pitfalls
    const commonPitfalls = this.identifyPitfalls(type, description);
    
    return {
      type,
      subtypes,
      expected_time_complexity: timeComplexity,
      expected_space_complexity: spaceComplexity,
      function_signature: functionSignature,
      common_pitfalls: commonPitfalls,
      analyzed_at: new Date()
    };
  }
  
  /**
   * Detect primary problem type
   */
  detectProblemType(description, tags) {
    const scores = {};
    
    // Score each type based on keyword matches and tags
    for (const [type, patterns] of Object.entries(this.typePatterns)) {
      let score = 0;
      
      // Check keywords in description
      for (const keyword of patterns.keywords) {
        if (description.includes(keyword)) {
          score += 2;  // Keyword match worth 2 points
        }
      }
      
      // Check tags (more reliable)
      for (const tag of patterns.tags) {
        if (tags.includes(tag)) {
          score += 5;  // Tag match worth 5 points
        }
      }
      
      scores[type] = score;
    }
    
    // Return type with highest score
    const sortedTypes = Object.entries(scores).sort((a, b) => b[1] - a[1]);
    const bestType = sortedTypes[0];
    
    logger.debug('Problem type detection', { scores, detected: bestType[0] });
    
    return bestType[1] > 0 ? bestType[0] : 'array';  // Default to array
  }
  
  /**
   * Identify specific patterns/subtypes
   */
  identifyPatterns(description, tags, primaryType) {
    const patterns = [];
    
    // Pattern detection based on keywords
    const patternKeywords = {
      'two-pointer': ['two pointer', 'left and right', 'start and end'],
      'sliding-window': ['sliding window', 'window', 'contiguous'],
      'hash-table': ['hash', 'map', 'dictionary', 'count', 'frequency'],
      'sorting': ['sort', 'sorted', 'order'],
      'stack': ['stack', 'last in first out', 'lifo', 'parentheses'],
      'queue': ['queue', 'first in first out', 'fifo'],
      'heap': ['heap', 'priority queue', 'kth largest', 'kth smallest'],
      'dfs': ['depth first', 'dfs', 'recursion', 'backtrack'],
      'bfs': ['breadth first', 'bfs', 'level order', 'shortest path'],
      'binary-search': ['binary search', 'log n', 'divide'],
      'prefix-sum': ['prefix sum', 'cumulative', 'range sum'],
      'monotonic-stack': ['monotonic', 'next greater', 'next smaller']
    };
    
    for (const [pattern, keywords] of Object.entries(patternKeywords)) {
      for (const keyword of keywords) {
        if (description.includes(keyword) || tags.includes(pattern)) {
          patterns.push(pattern);
          break;
        }
      }
    }
    
    return [...new Set(patterns)];  // Remove duplicates
  }
  
  /**
   * Infer expected time and space complexity
   */
  inferComplexity(description, constraints, type) {
    let timeComplexity = 'O(n)';  // Default
    let spaceComplexity = 'O(1)';  // Default
    
    // Step 1: Infer from constraint size
    const maxN = this.getMaxConstraintSize(constraints);
    if (maxN) {
      for (const threshold of this.complexityThresholds) {
        if (maxN <= threshold.maxN) {
          timeComplexity = threshold.complexity;
          break;
        }
      }
    }
    
    // Step 2: Refine based on description hints
    const patterns = this.typePatterns[type];
    if (patterns && patterns.complexity_hints) {
      for (const [complexity, hints] of Object.entries(patterns.complexity_hints)) {
        for (const hint of hints) {
          if (description.includes(hint)) {
            timeComplexity = complexity;
            break;
          }
        }
      }
    }
    
    // Step 3: Infer space complexity
    if (description.includes('constant space') || description.includes('o(1)')) {
      spaceComplexity = 'O(1)';
    } else if (description.includes('recursion') || description.includes('call stack')) {
      spaceComplexity = 'O(n)';  // Recursion stack
    } else if (type === 'dp' && description.includes('2d')) {
      spaceComplexity = 'O(n²)';
    } else if (type === 'graph' || type === 'tree') {
      spaceComplexity = 'O(n)';  // Usually need to store graph/tree
    } else {
      spaceComplexity = 'O(n)';  // Common default
    }
    
    logger.debug('Complexity inference', {
      maxN,
      timeComplexity,
      spaceComplexity,
      type
    });
    
    return { timeComplexity, spaceComplexity };
  }
  
  /**
   * Get maximum constraint size (for complexity inference)
   */
  getMaxConstraintSize(constraints) {
    // Look for array length, node count, or similar size constraints
    const sizeKeys = ['array_length', 'node_count', 'n', 'length', 'size'];
    
    for (const key of sizeKeys) {
      if (constraints[key] && constraints[key].max) {
        return constraints[key].max;
      }
    }
    
    // Fallback: Look for any numeric max value
    for (const [key, value] of Object.entries(constraints)) {
      if (value && typeof value === 'object' && value.max) {
        return value.max;
      }
    }
    
    return null;
  }
  
  /**
   * Extract function signature from problem description
   */
  extractFunctionSignature(description, title) {
    // Look for function definition in description
    const functionPatterns = [
      // C++ style: int functionName(vector<int>& nums, int target)
      /(\w+)\s+(\w+)\s*\(([^)]+)\)/,
      
      // Python style: def functionName(nums: List[int], target: int) -> int:
      /def\s+(\w+)\s*\(([^)]+)\)\s*->\s*(\w+)/,
      
      // Java style: public int functionName(int[] nums, int target)
      /(?:public|private|protected)?\s*(\w+)\s+(\w+)\s*\(([^)]+)\)/
    ];
    
    for (const pattern of functionPatterns) {
      const match = description.match(pattern);
      if (match) {
        return this.parseFunctionSignature(match);
      }
    }
    
    // Fallback: Generate from title
    return {
      name: this.titleToFunctionName(title),
      parameters: [
        { name: 'input', type: 'array<int>' }  // Generic
      ],
      return_type: 'int'
    };
  }
  
  /**
   * Parse function signature from regex match
   */
  parseFunctionSignature(match) {
    // This is simplified - production would handle all language syntaxes
    const name = match[2] || match[1];
    const paramsStr = match[3] || match[2];
    
    // Parse parameters (simplified)
    const parameters = paramsStr.split(',').map(param => {
      const parts = param.trim().split(/\s+/);
      return {
        name: parts[parts.length - 1].replace(/[&*\[\]]/g, ''),
        type: parts.slice(0, -1).join(' ') || 'unknown'
      };
    });
    
    const returnType = match[1] || 'unknown';
    
    return {
      name,
      parameters,
      return_type: returnType
    };
  }
  
  /**
   * Convert title to function name (camelCase)
   */
  titleToFunctionName(title) {
    // "Two Sum" → "twoSum"
    return title
      .split(/\s+/)
      .map((word, i) => {
        word = word.replace(/[^a-zA-Z0-9]/g, '');
        if (i === 0) return word.toLowerCase();
        return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
      })
      .join('');
  }
  
  /**
   * Identify common pitfalls for this problem type
   */
  identifyPitfalls(type, description) {
    const pitfalls = [];
    
    // Type-specific pitfalls
    const typePitfalls = {
      'array': [
        'empty array',
        'single element',
        'all duplicates',
        'sorted vs unsorted',
        'negative numbers',
        'integer overflow'
      ],
      'string': [
        'empty string',
        'single character',
        'all same characters',
        'case sensitivity',
        'special characters',
        'unicode'
      ],
      'linked-list': [
        'empty list',
        'single node',
        'cycle detection',
        'null pointer'
      ],
      'tree': [
        'empty tree',
        'single node',
        'skewed tree',
        'balanced vs unbalanced'
      ],
      'graph': [
        'disconnected graph',
        'self-loops',
        'multiple edges',
        'directed vs undirected'
      ],
      'dp': [
        'base case',
        'memoization',
        'order of iteration',
        'space optimization'
      ]
    };
    
    if (typePitfalls[type]) {
      pitfalls.push(...typePitfalls[type]);
    }
    
    // Description-specific pitfalls
    if (description.includes('unique') || description.includes('distinct')) {
      pitfalls.push('duplicates handling');
    }
    
    if (description.includes('sorted')) {
      pitfalls.push('maintaining sorted order');
    }
    
    return pitfalls;
  }
}

// ============================================================================
// BATCH PROCESSING
// ============================================================================

/**
 * Analyze all problems in database that need metadata enrichment
 */
async function analyzeAllProblems() {
  const mongoose = require('mongoose');
  const { Problem } = require('../models');
  
  try {
    await mongoose.connect(
      process.env.MONGODB_URI || 'mongodb://localhost:27017/coding-platform'
    );
    logger.info('Connected to MongoDB');
    
    const engine = new ProblemUnderstandingEngine();
    
    // Find problems with incomplete metadata
    const problems = await Problem.find({
      $or: [
        { 'metadata.expected_time_complexity': null },
        { 'metadata.expected_time_complexity': { $exists: false } }
      ]
    });
    
    logger.info(`Found ${problems.length} problems to analyze`);
    
    for (const problem of problems) {
      try {
        logger.info(`Analyzing: ${problem.title}`);
        
        const metadata = engine.analyze(problem);
        
        // Update problem
        problem.metadata = {
          ...problem.metadata,
          ...metadata
        };
        
        await problem.save();
        
        logger.info(`✓ Updated metadata for: ${problem.title}`);
        
      } catch (error) {
        logger.error(`Failed to analyze: ${problem.title}`, { error: error.message });
      }
    }
    
    logger.info('Analysis complete');
    
  } catch (error) {
    logger.error('Batch analysis failed', { error: error.message });
    throw error;
  } finally {
    await mongoose.connection.close();
  }
}

// Run if executed directly
if (require.main === module) {
  analyzeAllProblems();
}

module.exports = ProblemUnderstandingEngine;
