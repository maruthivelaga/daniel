/**
 * RULES-BASED TEST STRATEGY ENGINE
 * 
 * PHILOSOPHY:
 * - Deterministic rules for 70% of problems
 * - Generates TEST STRATEGIES, not raw test cases
 * - Pattern matching based on problem type, constraints, tags
 * - Outputs JSON blueprints consumed by test-generator.js
 * 
 * ARCHITECTURE:
 * 1. Rule Set Registry (organized by problem type)
 * 2. Constraint Analyzer (maps constraints to test categories)
 * 3. Pattern Matcher (detects common anti-patterns to trap)
 * 4. Strategy Builder (combines all rules into unified strategy)
 * 
 * DESIGN PRINCIPLES:
 * - Rules are independent and composable
 * - Strategies are context-aware (constraints + type + tags)
 * - Edge cases derived mathematically from constraints
 * - Trap cases based on human psychology (common mistakes)
 */

const logger = require('../utils/logger');

class RulesEngine {
  constructor() {
    // Rule registry: problem_type → rule functions
    this.ruleRegistry = {
      array: this.arrayRules.bind(this),
      string: this.stringRules.bind(this),
      graph: this.graphRules.bind(this),
      tree: this.treeRules.bind(this),
      'dynamic-programming': this.dpRules.bind(this),
      math: this.mathRules.bind(this),
      'linked-list': this.linkedListRules.bind(this),
      greedy: this.greedyRules.bind(this),
      'binary-search': this.binarySearchRules.bind(this),
      backtracking: this.backtrackingRules.bind(this)
    };

    // Common edge case patterns (reusable across types)
    this.universalEdgeCases = {
      size: ['empty', 'single_element', 'two_elements', 'max_size', 'near_max_size'],
      values: ['all_zeros', 'all_ones', 'all_same', 'all_different', 'min_value', 'max_value'],
      distribution: ['sorted_ascending', 'sorted_descending', 'reverse_sorted', 'nearly_sorted'],
      special: ['duplicates_allowed', 'no_duplicates', 'negative_numbers', 'mixed_signs']
    };

    // Common trap cases (mistakes developers make)
    this.universalTrapCases = [
      'off_by_one',              // Fencepost errors
      'integer_overflow',        // sum(large_array) exceeds INT_MAX
      'uninitialized_variables', // Forgot to set base case
      'wrong_comparison',        // Used > instead of >=
      'unsorted_assumption',     // Assumed input is sorted
      'null_pointer',            // Didn't check null/undefined
      'mutating_input',          // Modified input array (side effects)
      'case_sensitivity',        // String comparisons
      'leading_zeros'            // Numeric strings like "007"
    ];
  }

  /**
   * MAIN ENTRY POINT
   * Generate test strategy for a problem
   * 
   * @param {Object} metadata - Enhanced metadata from ProblemUnderstandingEngine
   * @returns {Object} Test strategy JSON
   */
  generateStrategy(metadata) {
    const startTime = Date.now();

    try {
      logger.info(`[RulesEngine] Generating strategy for: ${metadata.title}`);

      // 1. Identify primary problem type
      const primaryType = metadata.enhanced_metadata?.problem_type || 'array';

      // 2. Get type-specific rules
      const typeRules = this.getTypeRules(primaryType, metadata);

      // 3. Get constraint-based rules
      const constraintRules = this.getConstraintRules(metadata.constraints);

      // 4. Get pattern-based rules (two-pointer, sliding window, etc.)
      const patternRules = this.getPatternRules(metadata.enhanced_metadata?.patterns || []);

      // 5. Merge all rules into unified strategy
      const strategy = this.mergeStrategies(typeRules, constraintRules, patternRules, metadata);

      // 6. Add complexity expectations
      strategy.complexity_target = metadata.enhanced_metadata?.expected_max_complexity || 'O(n)';

      // 7. Add test distribution (sanity vs edge vs trap vs stress)
      strategy.distribution = this.calculateDistribution(metadata.difficulty);

      const duration = Date.now() - startTime;
      logger.info(`[RulesEngine] Strategy generated in ${duration}ms`, {
        problem_id: metadata._id,
        categories: strategy.categories.length,
        edge_cases: strategy.edge_cases.length,
        trap_cases: strategy.trap_cases.length
      });

      return strategy;

    } catch (error) {
      logger.error(`[RulesEngine] Strategy generation failed:`, error);
      throw error;
    }
  }

  /**
   * Get type-specific rules from registry
   */
  getTypeRules(type, metadata) {
    const ruleFunction = this.ruleRegistry[type] || this.arrayRules.bind(this);
    return ruleFunction(metadata);
  }

  /**
   * ARRAY PROBLEM RULES
   * Applies to: sorting, searching, subarrays, two-pointer, sliding window
   */
  arrayRules(metadata) {
    const strategy = {
      categories: ['sanity', 'edge', 'trap', 'stress'],
      edge_cases: [],
      trap_cases: [],
      stress_tests: [],
      specific_rules: []
    };

    // Edge cases based on array size
    strategy.edge_cases.push(
      'empty_array',
      'single_element',
      'two_elements',
      'all_same_elements',
      'all_different_elements'
    );

    // Check constraints for size limits
    const sizeConstraint = this.findConstraint(metadata.constraints, 'array_length', 'nums_length', 'n');
    if (sizeConstraint) {
      if (sizeConstraint.max >= 10000) {
        strategy.edge_cases.push('max_size_array', 'near_max_size');
        strategy.stress_tests.push('max_n_random_elements', 'max_n_sorted', 'max_n_reverse_sorted');
      }
    }

    // Value range edge cases
    const valueConstraint = this.findConstraint(metadata.constraints, 'nums[i]', 'arr[i]', 'value');
    if (valueConstraint) {
      strategy.edge_cases.push('min_value_elements', 'max_value_elements');
      
      if (valueConstraint.min < 0) {
        strategy.edge_cases.push('negative_numbers', 'mixed_positive_negative');
        strategy.trap_cases.push('sign_handling');
      }

      if (valueConstraint.max >= 1000000) {
        strategy.trap_cases.push('integer_overflow_in_sum');
      }
    }

    // Common array traps
    strategy.trap_cases.push(
      'off_by_one_indexing',
      'assumed_sorted_input',
      'mutated_input_array',
      'forgot_duplicates'
    );

    // Sorting-specific rules
    if (metadata.tags?.includes('sorting') || metadata.description?.includes('sort')) {
      strategy.edge_cases.push('already_sorted', 'reverse_sorted', 'nearly_sorted');
      strategy.trap_cases.push('stable_sort_required', 'custom_comparator');
    }

    // Subarray-specific rules
    if (metadata.description?.match(/subarray|contiguous/i)) {
      strategy.edge_cases.push('entire_array_is_answer', 'single_element_subarray', 'no_valid_subarray');
      strategy.trap_cases.push('negative_sum_in_subarray', 'kadane_algorithm_edge_case');
    }

    return strategy;
  }

  /**
   * STRING PROBLEM RULES
   * Applies to: parsing, pattern matching, palindromes, anagrams
   */
  stringRules(metadata) {
    const strategy = {
      categories: ['sanity', 'edge', 'trap', 'stress'],
      edge_cases: [],
      trap_cases: [],
      stress_tests: [],
      specific_rules: []
    };

    // String size edge cases
    strategy.edge_cases.push(
      'empty_string',
      'single_character',
      'two_characters',
      'all_same_character',
      'all_different_characters'
    );

    // Character set considerations
    if (metadata.description?.match(/lowercase|uppercase/i)) {
      strategy.edge_cases.push('all_lowercase', 'all_uppercase');
      strategy.trap_cases.push('case_sensitivity');
    }

    if (metadata.description?.match(/alphanumeric|digit/i)) {
      strategy.edge_cases.push('only_letters', 'only_digits', 'mixed_alphanumeric');
      strategy.trap_cases.push('special_characters');
    }

    // Palindrome-specific
    if (metadata.title?.match(/palindrome/i) || metadata.description?.match(/palindrome/i)) {
      strategy.edge_cases.push('odd_length_palindrome', 'even_length_palindrome', 'not_palindrome');
      strategy.trap_cases.push('spaces_in_palindrome', 'ignore_case_palindrome');
    }

    // Pattern matching / substring
    if (metadata.description?.match(/substring|pattern|match/i)) {
      strategy.edge_cases.push('pattern_not_found', 'pattern_at_start', 'pattern_at_end', 'overlapping_patterns');
      strategy.trap_cases.push('kmp_algorithm_needed', 'regex_vs_manual');
    }

    // String comparison traps
    strategy.trap_cases.push(
      'leading_trailing_spaces',
      'unicode_characters',
      'null_vs_empty_string'
    );

    // Stress tests
    const sizeConstraint = this.findConstraint(metadata.constraints, 's_length', 'string_length', 'n');
    if (sizeConstraint && sizeConstraint.max >= 10000) {
      strategy.stress_tests.push('max_length_string', 'max_length_repeating_char');
    }

    return strategy;
  }

  /**
   * GRAPH PROBLEM RULES
   * Applies to: BFS, DFS, shortest path, connectivity, cycles
   */
  graphRules(metadata) {
    const strategy = {
      categories: ['sanity', 'edge', 'trap', 'stress'],
      edge_cases: [],
      trap_cases: [],
      stress_tests: [],
      specific_rules: []
    };

    // Graph size edge cases
    strategy.edge_cases.push(
      'single_node',
      'two_nodes_connected',
      'two_nodes_disconnected',
      'disconnected_components',
      'fully_connected_graph'
    );

    // Graph structure patterns
    strategy.edge_cases.push(
      'linear_chain',       // 1→2→3→4
      'star_graph',         // Center node connected to all others
      'cycle_graph',        // Circular
      'tree_structure',     // No cycles
      'self_loop',          // Node points to itself
      'multiple_edges'      // Parallel edges between same nodes
    );

    // Directed vs Undirected
    if (metadata.description?.match(/directed/i)) {
      strategy.edge_cases.push('no_outgoing_edges', 'no_incoming_edges');
      strategy.trap_cases.push('bidirectional_vs_unidirectional');
    }

    // Weighted graphs
    if (metadata.description?.match(/weight|cost|distance/i)) {
      strategy.edge_cases.push('negative_weights', 'zero_weights', 'very_large_weights');
      strategy.trap_cases.push('dijkstra_with_negative_weights', 'bellman_ford_needed');
    }

    // Cycle detection
    if (metadata.description?.match(/cycle|circular/i)) {
      strategy.edge_cases.push('no_cycle', 'single_cycle', 'multiple_cycles');
      strategy.trap_cases.push('dfs_visited_tracking');
    }

    // Common graph traps
    strategy.trap_cases.push(
      'forgot_visited_set',
      'infinite_loop_in_cycle',
      'wrong_adjacency_representation',
      'bfs_vs_dfs_choice'
    );

    // Stress tests
    const nodeConstraint = this.findConstraint(metadata.constraints, 'n', 'nodes', 'vertices');
    if (nodeConstraint && nodeConstraint.max >= 1000) {
      strategy.stress_tests.push('max_nodes_sparse_graph', 'max_nodes_dense_graph');
    }

    return strategy;
  }

  /**
   * TREE PROBLEM RULES
   * Applies to: BST, binary tree traversal, LCA, paths
   */
  treeRules(metadata) {
    const strategy = {
      categories: ['sanity', 'edge', 'trap', 'stress'],
      edge_cases: [],
      trap_cases: [],
      stress_tests: [],
      specific_rules: []
    };

    // Tree structure edge cases
    strategy.edge_cases.push(
      'null_tree',
      'single_node',
      'only_left_children',   // Skewed left
      'only_right_children',  // Skewed right
      'complete_binary_tree',
      'perfect_binary_tree',
      'unbalanced_tree'
    );

    // BST-specific rules
    if (metadata.title?.match(/BST|Binary Search Tree/i) || metadata.tags?.includes('binary-search-tree')) {
      strategy.edge_cases.push('bst_min_max_values', 'bst_single_path', 'bst_duplicate_values');
      strategy.trap_cases.push('bst_inorder_sorted', 'bst_validation_trap');
    }

    // Traversal-specific
    if (metadata.description?.match(/inorder|preorder|postorder|level.*order/i)) {
      strategy.edge_cases.push('different_traversal_orders');
      strategy.trap_cases.push('iterative_vs_recursive');
    }

    // Path problems
    if (metadata.description?.match(/path|ancestor|lca/i)) {
      strategy.edge_cases.push('path_not_exists', 'path_to_root', 'path_to_leaf');
      strategy.trap_cases.push('path_sum_negative_nodes');
    }

    // Common tree traps
    strategy.trap_cases.push(
      'null_pointer_children',
      'forgot_base_case',
      'wrong_recursion_order',
      'height_vs_depth_confusion'
    );

    // Stress tests
    const nodeConstraint = this.findConstraint(metadata.constraints, 'n', 'nodes');
    if (nodeConstraint && nodeConstraint.max >= 1000) {
      strategy.stress_tests.push('max_nodes_balanced', 'max_nodes_skewed');
    }

    return strategy;
  }

  /**
   * DYNAMIC PROGRAMMING RULES
   * Applies to: DP, memoization, tabulation, optimization
   */
  dpRules(metadata) {
    const strategy = {
      categories: ['sanity', 'edge', 'trap', 'stress'],
      edge_cases: [],
      trap_cases: [],
      stress_tests: [],
      specific_rules: []
    };

    // DP state space edge cases
    strategy.edge_cases.push(
      'base_case_zero',
      'base_case_one',
      'trivial_solution',
      'no_valid_solution'
    );

    // Knapsack-type problems
    if (metadata.description?.match(/knapsack|capacity|weight/i)) {
      strategy.edge_cases.push('zero_capacity', 'infinite_capacity', 'single_item');
      strategy.trap_cases.push('unbounded_vs_bounded', 'fractional_knapsack');
    }

    // Sequence problems (LIS, LCS, edit distance)
    if (metadata.description?.match(/sequence|subsequence|subarray/i)) {
      strategy.edge_cases.push('entire_sequence', 'no_common_subsequence', 'identical_sequences');
      strategy.trap_cases.push('subsequence_vs_substring', 'nlogn_lis_optimization');
    }

    // State transition traps
    strategy.trap_cases.push(
      'forgot_memoization',
      'wrong_state_definition',
      'overlapping_subproblems_missed',
      'bottom_up_vs_top_down',
      'space_optimization_1d_array'
    );

    // Stress tests
    const sizeConstraint = this.findConstraint(metadata.constraints, 'n', 'length');
    if (sizeConstraint && sizeConstraint.max >= 1000) {
      strategy.stress_tests.push('max_n_worst_case', 'max_n_best_case');
    }

    return strategy;
  }

  /**
   * MATH PROBLEM RULES
   * Applies to: number theory, combinatorics, probability
   */
  mathRules(metadata) {
    const strategy = {
      categories: ['sanity', 'edge', 'trap', 'stress'],
      edge_cases: [],
      trap_cases: [],
      stress_tests: [],
      specific_rules: []
    };

    // Numeric edge cases
    strategy.edge_cases.push(
      'zero',
      'one',
      'negative_number',
      'prime_number',
      'composite_number',
      'power_of_two'
    );

    // Prime-related
    if (metadata.description?.match(/prime|factor|divisor/i)) {
      strategy.edge_cases.push('small_primes', 'large_primes', 'twin_primes');
      strategy.trap_cases.push('sieve_of_eratosthenes', 'trial_division_limit');
    }

    // Modulo arithmetic
    if (metadata.description?.match(/modulo|mod|10\^9\+7/i)) {
      strategy.edge_cases.push('result_before_mod', 'result_after_mod');
      strategy.trap_cases.push('modulo_negative_numbers', 'modular_inverse');
    }

    // GCD/LCM
    if (metadata.description?.match(/gcd|lcm|greatest.*common|least.*common/i)) {
      strategy.edge_cases.push('coprime_numbers', 'one_divides_other');
      strategy.trap_cases.push('euclidean_algorithm');
    }

    // Overflow traps
    strategy.trap_cases.push(
      'integer_overflow',
      'floating_point_precision',
      'use_long_instead_of_int'
    );

    return strategy;
  }

  /**
   * LINKED LIST RULES
   */
  linkedListRules(metadata) {
    const strategy = {
      categories: ['sanity', 'edge', 'trap', 'stress'],
      edge_cases: ['null_list', 'single_node', 'two_nodes', 'circular_list'],
      trap_cases: ['null_pointer', 'lost_reference', 'cycle_detection', 'dummy_head_technique'],
      stress_tests: [],
      specific_rules: []
    };

    const sizeConstraint = this.findConstraint(metadata.constraints, 'n', 'nodes');
    if (sizeConstraint && sizeConstraint.max >= 1000) {
      strategy.stress_tests.push('max_length_list');
    }

    return strategy;
  }

  /**
   * GREEDY ALGORITHM RULES
   */
  greedyRules(metadata) {
    const strategy = {
      categories: ['sanity', 'edge', 'trap', 'stress'],
      edge_cases: ['single_choice', 'all_same_choices', 'no_valid_choice'],
      trap_cases: ['greedy_vs_dp', 'sorting_first', 'counterexample_exists'],
      stress_tests: [],
      specific_rules: []
    };

    return strategy;
  }

  /**
   * BINARY SEARCH RULES
   */
  binarySearchRules(metadata) {
    const strategy = {
      categories: ['sanity', 'edge', 'trap', 'stress'],
      edge_cases: ['target_not_found', 'target_at_start', 'target_at_end', 'duplicate_targets'],
      trap_cases: ['off_by_one', 'infinite_loop', 'left_right_bounds', 'mid_calculation_overflow'],
      stress_tests: [],
      specific_rules: []
    };

    return strategy;
  }

  /**
   * BACKTRACKING RULES
   */
  backtrackingRules(metadata) {
    const strategy = {
      categories: ['sanity', 'edge', 'trap', 'stress'],
      edge_cases: ['no_solution', 'single_solution', 'multiple_solutions'],
      trap_cases: ['pruning_optimization', 'state_mutation', 'backtracking_order'],
      stress_tests: [],
      specific_rules: []
    };

    return strategy;
  }

  /**
   * CONSTRAINT-BASED RULES
   * Derive test cases from constraint analysis
   */
  getConstraintRules(constraints) {
    const rules = {
      edge_cases: [],
      stress_tests: []
    };

    if (!constraints || constraints.length === 0) {
      return rules;
    }

    constraints.forEach(constraint => {
      // Max size stress tests
      if (constraint.max !== undefined && constraint.max >= 10000) {
        rules.stress_tests.push({
          type: 'max_constraint',
          variable: constraint.variable,
          value: constraint.max
        });
      }

      // Min/max value edge cases
      if (constraint.min !== undefined) {
        rules.edge_cases.push({
          type: 'min_value',
          variable: constraint.variable,
          value: constraint.min
        });
      }
      if (constraint.max !== undefined) {
        rules.edge_cases.push({
          type: 'max_value',
          variable: constraint.variable,
          value: constraint.max
        });
      }

      // Boundary testing (near limits)
      if (constraint.min !== undefined && constraint.max !== undefined) {
        rules.edge_cases.push({
          type: 'near_boundary',
          variable: constraint.variable,
          value: constraint.min + 1
        });
        rules.edge_cases.push({
          type: 'near_boundary',
          variable: constraint.variable,
          value: constraint.max - 1
        });
      }
    });

    return rules;
  }

  /**
   * PATTERN-BASED RULES
   * Derive test cases from algorithmic patterns
   */
  getPatternRules(patterns) {
    const rules = {
      edge_cases: [],
      trap_cases: []
    };

    patterns.forEach(pattern => {
      switch (pattern) {
        case 'two-pointer':
          rules.trap_cases.push('pointers_cross', 'pointers_meet_middle');
          break;
        case 'sliding-window':
          rules.trap_cases.push('window_size_validation', 'window_boundary');
          break;
        case 'binary-search':
          rules.trap_cases.push('mid_overflow', 'infinite_loop');
          break;
        case 'dfs':
        case 'bfs':
          rules.trap_cases.push('visited_tracking', 'recursion_depth');
          break;
        case 'memoization':
          rules.trap_cases.push('cache_invalidation', 'state_key_collision');
          break;
      }
    });

    return rules;
  }

  /**
   * MERGE STRATEGIES
   * Combine type-specific, constraint, and pattern rules
   */
  mergeStrategies(typeRules, constraintRules, patternRules, metadata) {
    const merged = {
      problem_id: metadata._id,
      title: metadata.title,
      categories: typeRules.categories || ['sanity', 'edge', 'stress'],
      edge_cases: [...new Set([
        ...(typeRules.edge_cases || []),
        ...(constraintRules.edge_cases || []).map(e => e.type || e),
        ...(patternRules.edge_cases || [])
      ])],
      trap_cases: [...new Set([
        ...(typeRules.trap_cases || []),
        ...(patternRules.trap_cases || [])
      ])],
      stress_tests: [...new Set([
        ...(typeRules.stress_tests || []),
        ...(constraintRules.stress_tests || []).map(s => s.type || s)
      ])],
      specific_rules: typeRules.specific_rules || []
    };

    return merged;
  }

  /**
   * CALCULATE TEST DISTRIBUTION
   * How many tests per category based on difficulty
   */
  calculateDistribution(difficulty) {
    const distributions = {
      'easy': {
        sanity: 3,    // Example cases
        edge: 5,      // Edge cases
        trap: 2,      // Common mistakes
        stress: 2,    // Performance tests
        visible: 5,   // 30% visible
        hidden: 12    // 70% hidden
      },
      'medium': {
        sanity: 3,
        edge: 7,
        trap: 4,
        stress: 3,
        visible: 6,
        hidden: 14
      },
      'hard': {
        sanity: 3,
        edge: 10,
        trap: 6,
        stress: 5,
        visible: 8,
        hidden: 16
      }
    };

    return distributions[difficulty.toLowerCase()] || distributions['medium'];
  }

  /**
   * UTILITY: Find constraint by variable name
   */
  findConstraint(constraints, ...possibleNames) {
    if (!constraints) return null;

    for (const constraint of constraints) {
      if (possibleNames.some(name => constraint.variable?.includes(name))) {
        return constraint;
      }
    }

    return null;
  }
}

module.exports = RulesEngine;
