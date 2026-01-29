/**
 * COMPREHENSIVE TEST CASE GENERATOR
 * 
 * Generates 1200+ test cases for each problem with:
 * - Visible: 3-5 sanity tests (examples)
 * - Hidden: 50-100 tests (edge, trap, corner cases)
 * - Edge Cases: 500-700 boundary tests
 * - Performance: 500-700 stress/large input tests
 * 
 * Total: 1200-1500 test cases per problem
 */

const logger = require('../utils/logger');

class ComprehensiveTestGenerator {
  constructor() {
    this.seed = 42;
    this.testIdCounter = 0;
  }

  /**
   * Generate complete test suite with 1200+ test cases
   */
  async generateComprehensiveTestSuite(problem) {
    logger.info(`[ComprehensiveTestGen] Generating 1200+ tests for: ${problem.title}`);
    
    const constraints = problem.metadata.constraints;
    const problemType = problem.metadata.type;
    
    const testSuite = {
      visible: [],
      hidden: [],
      edge_cases: [],
      performance_tests: []
    };

    try {
      // 1. VISIBLE TESTS (3-5) - From examples
      testSuite.visible = this.generateVisibleTests(problem);
      logger.info(`Generated ${testSuite.visible.length} visible tests`);

      // 2. HIDDEN TESTS (50-100) - Edge, trap, corner cases
      testSuite.hidden = this.generateHiddenTests(problem, constraints, problemType);
      logger.info(`Generated ${testSuite.hidden.length} hidden tests`);

      // 3. EDGE CASES (500-700) - Comprehensive boundary testing
      testSuite.edge_cases = await this.generateEdgeCases(problem, constraints, problemType);
      logger.info(`Generated ${testSuite.edge_cases.length} edge case tests`);

      // 4. PERFORMANCE TESTS (500-700) - Large inputs, stress tests
      testSuite.performance_tests = await this.generatePerformanceTests(problem, constraints, problemType);
      logger.info(`Generated ${testSuite.performance_tests.length} performance tests`);

      const totalTests = testSuite.visible.length + testSuite.hidden.length + 
                        testSuite.edge_cases.length + testSuite.performance_tests.length;

      logger.info(`[ComprehensiveTestGen] Total test cases: ${totalTests}`);

      return {
        ...testSuite,
        generation_strategy: {
          method: 'comprehensive',
          rules_applied: [
            'visible_from_examples',
            'hidden_edge_trap_corner',
            'boundary_value_analysis',
            'stress_testing',
            'large_input_generation'
          ],
          generated_at: new Date(),
          total_generated: totalTests
        },
        stats: {
          total_count: totalTests,
          by_category: {
            sanity: testSuite.visible.length,
            hidden: testSuite.hidden.length,
            edge: testSuite.edge_cases.length,
            performance: testSuite.performance_tests.length
          }
        }
      };
    } catch (error) {
      logger.error('[ComprehensiveTestGen] Error generating tests:', error);
      throw error;
    }
  }

  /**
   * Generate 3-5 visible tests from problem examples
   */
  generateVisibleTests(problem) {
    const visible = [];
    const examples = problem.description.examples || [];

    // Use all examples up to 5
    for (let i = 0; i < Math.min(examples.length, 5); i++) {
      const example = examples[i];
      visible.push({
        id: `visible-${i + 1}`,
        input: this.parseInput(example.input, problem),
        output: this.parseOutput(example.output, problem),
        explanation: example.explanation || '',
        category: 'sanity',
        difficulty_level: 1
      });
    }

    // If less than 3, generate simple cases
    while (visible.length < 3) {
      visible.push(this.generateSimpleCase(visible.length + 1, problem));
    }

    return visible;
  }

  /**
   * Generate 50-100 hidden tests (edge, trap, corner cases)
   */
  generateHiddenTests(problem, constraints, problemType) {
    const hidden = [];
    const targetCount = 75; // Middle of 50-100 range

    // Edge cases (30%)
    const edgeCount = Math.floor(targetCount * 0.3);
    for (let i = 0; i < edgeCount; i++) {
      hidden.push(this.generateEdgeCase(i, problem, constraints, problemType));
    }

    // Trap cases (30%)
    const trapCount = Math.floor(targetCount * 0.3);
    for (let i = 0; i < trapCount; i++) {
      hidden.push(this.generateTrapCase(i, problem, constraints, problemType));
    }

    // Corner cases (20%)
    const cornerCount = Math.floor(targetCount * 0.2);
    for (let i = 0; i < cornerCount; i++) {
      hidden.push(this.generateCornerCase(i, problem, constraints, problemType));
    }

    // Random valid cases (20%)
    const randomCount = targetCount - (edgeCount + trapCount + cornerCount);
    for (let i = 0; i < randomCount; i++) {
      hidden.push(this.generateRandomCase(i, problem, constraints, problemType));
    }

    return hidden;
  }

  /**
   * Generate 500-700 edge cases (comprehensive boundary testing)
   */
  async generateEdgeCases(problem, constraints, problemType) {
    const edgeCases = [];
    const targetCount = 600; // Middle of 500-700 range

    logger.info(`Generating ${targetCount} edge cases...`);

    // Distribute across different edge case types
    const edgeTypes = this.getEdgeTypesForProblem(problemType);
    const casesPerType = Math.floor(targetCount / edgeTypes.length);

    for (const edgeType of edgeTypes) {
      for (let i = 0; i < casesPerType; i++) {
        try {
          const testCase = await this.generateSpecificEdgeCase(
            edgeCases.length, 
            edgeType, 
            problem, 
            constraints, 
            problemType
          );
          if (testCase) {
            edgeCases.push(testCase);
          }
        } catch (error) {
          logger.warn(`Failed to generate edge case ${edgeType}:`, error.message);
        }
      }
    }

    // Fill remaining with random boundary cases
    while (edgeCases.length < targetCount) {
      edgeCases.push(this.generateBoundaryCase(edgeCases.length, problem, constraints, problemType));
    }

    return edgeCases;
  }

  /**
   * Generate 500-700 performance tests (large inputs, stress tests)
   */
  async generatePerformanceTests(problem, constraints, problemType) {
    const perfTests = [];
    const targetCount = 600; // Middle of 500-700 range

    logger.info(`Generating ${targetCount} performance tests...`);

    // Get max constraints
    const maxN = this.getMaxConstraint(constraints, problemType);

    // Distribution of performance tests:
    // 40% - Maximum size inputs
    const maxSizeCount = Math.floor(targetCount * 0.4);
    for (let i = 0; i < maxSizeCount; i++) {
      perfTests.push(this.generateMaxSizeTest(i, problem, constraints, problemType, maxN));
    }

    // 30% - Large random inputs
    const largeRandomCount = Math.floor(targetCount * 0.3);
    for (let i = 0; i < largeRandomCount; i++) {
      perfTests.push(this.generateLargeRandomTest(i, problem, constraints, problemType, maxN));
    }

    // 20% - Worst case scenarios (for algorithm complexity)
    const worstCaseCount = Math.floor(targetCount * 0.2);
    for (let i = 0; i < worstCaseCount; i++) {
      perfTests.push(this.generateWorstCaseTest(i, problem, constraints, problemType, maxN));
    }

    // 10% - Medium to large inputs (scalability)
    const remainingCount = targetCount - (maxSizeCount + largeRandomCount + worstCaseCount);
    for (let i = 0; i < remainingCount; i++) {
      perfTests.push(this.generateScalabilityTest(i, problem, constraints, problemType, maxN));
    }

    return perfTests;
  }

  /**
   * Helper: Get edge types based on problem type
   */
  getEdgeTypesForProblem(problemType) {
    const commonEdges = [
      'empty_input',
      'single_element',
      'two_elements',
      'min_value',
      'max_value',
      'negative_values',
      'zero_values',
      'duplicate_values',
      'sorted_ascending',
      'sorted_descending',
      'reverse_sorted',
      'all_same',
      'all_different',
      'boundary_min',
      'boundary_max',
      'near_boundary',
      'alternating_pattern',
      'palindrome_input',
      'consecutive_values',
      'sparse_values'
    ];

    const typeSpecificEdges = {
      'array': [...commonEdges, 'large_gaps', 'small_gaps', 'mountain_array', 'valley_array'],
      'string': [...commonEdges, 'all_lowercase', 'all_uppercase', 'mixed_case', 'special_chars', 'unicode', 'whitespace'],
      'tree': ['single_node', 'linear_chain', 'complete_tree', 'skewed_left', 'skewed_right', 'balanced'],
      'graph': ['single_node', 'disconnected', 'cyclic', 'acyclic', 'complete_graph', 'sparse', 'dense'],
      'linked-list': ['single_node', 'two_nodes', 'cycle', 'no_cycle', 'even_length', 'odd_length'],
      'dp': [...commonEdges, 'fibonacci_pattern', 'geometric_growth', 'arithmetic_progression'],
      'math': ['prime_numbers', 'composite_numbers', 'powers_of_two', 'factorials', 'perfect_squares']
    };

    return typeSpecificEdges[problemType] || commonEdges;
  }

  /**
   * Generate specific edge case based on type
   */
  async generateSpecificEdgeCase(id, edgeType, problem, constraints, problemType) {
    const testId = `edge-${id + 1}-${edgeType}`;

    switch (problemType) {
      case 'array':
        return this.generateArrayEdgeCase(testId, edgeType, problem, constraints);
      
      case 'string':
        return this.generateStringEdgeCase(testId, edgeType, problem, constraints);
      
      case 'tree':
      case 'graph':
        return this.generateGraphEdgeCase(testId, edgeType, problem, constraints);
      
      default:
        return this.generateGenericEdgeCase(testId, edgeType, problem, constraints);
    }
  }

  /**
   * Generate array-specific edge cases
   */
  generateArrayEdgeCase(testId, edgeType, problem, constraints) {
    const maxN = constraints.n || constraints.array_length || 100000;
    const minVal = constraints.min_value || -1000000;
    const maxVal = constraints.max_value || 1000000;

    let input, output;

    switch (edgeType) {
      case 'empty_input':
        input = { nums: [] };
        output = this.computeExpectedOutput(input, problem);
        break;

      case 'single_element':
        input = { nums: [this.randomInt(minVal, maxVal)] };
        output = this.computeExpectedOutput(input, problem);
        break;

      case 'all_same':
        const val = this.randomInt(minVal, maxVal);
        const size = Math.min(100, maxN);
        input = { nums: Array(size).fill(val) };
        output = this.computeExpectedOutput(input, problem);
        break;

      case 'sorted_ascending':
        const ascSize = Math.min(100, maxN);
        input = { nums: Array.from({ length: ascSize }, (_, i) => minVal + i) };
        output = this.computeExpectedOutput(input, problem);
        break;

      case 'sorted_descending':
        const descSize = Math.min(100, maxN);
        input = { nums: Array.from({ length: descSize }, (_, i) => maxVal - i) };
        output = this.computeExpectedOutput(input, problem);
        break;

      case 'min_value':
        input = { nums: Array(Math.min(50, maxN)).fill(minVal) };
        output = this.computeExpectedOutput(input, problem);
        break;

      case 'max_value':
        input = { nums: Array(Math.min(50, maxN)).fill(maxVal) };
        output = this.computeExpectedOutput(input, problem);
        break;

      case 'alternating_pattern':
        const altSize = Math.min(100, maxN);
        input = { nums: Array.from({ length: altSize }, (_, i) => i % 2 === 0 ? minVal : maxVal) };
        output = this.computeExpectedOutput(input, problem);
        break;

      default:
        input = { nums: this.generateRandomArray(Math.min(50, maxN), minVal, maxVal) };
        output = this.computeExpectedOutput(input, problem);
    }

    return {
      id: testId,
      input,
      output,
      category: 'edge',
      difficulty_level: 5,
      explanation: `Edge case: ${edgeType}`
    };
  }

  /**
   * Generate string-specific edge cases
   */
  generateStringEdgeCase(testId, edgeType, problem, constraints) {
    const maxLen = constraints.n || constraints.length || 100000;
    let input, output;

    switch (edgeType) {
      case 'empty_input':
        input = { s: '' };
        break;

      case 'single_element':
        input = { s: 'a' };
        break;

      case 'all_same':
        input = { s: 'a'.repeat(Math.min(100, maxLen)) };
        break;

      case 'palindrome_input':
        const half = 'abcdefg';
        input = { s: half + half.split('').reverse().join('') };
        break;

      case 'all_lowercase':
        input = { s: this.generateRandomString(Math.min(100, maxLen), 'lowercase') };
        break;

      case 'all_uppercase':
        input = { s: this.generateRandomString(Math.min(100, maxLen), 'uppercase') };
        break;

      case 'mixed_case':
        input = { s: this.generateRandomString(Math.min(100, maxLen), 'mixed') };
        break;

      default:
        input = { s: this.generateRandomString(Math.min(50, maxLen), 'lowercase') };
    }

    output = this.computeExpectedOutput(input, problem);

    return {
      id: testId,
      input,
      output,
      category: 'edge',
      difficulty_level: 5,
      explanation: `String edge case: ${edgeType}`
    };
  }

  /**
   * Generate graph/tree edge cases
   */
  generateGraphEdgeCase(testId, edgeType, problem, constraints) {
    // Simplified graph generation
    const input = { nodes: 1, edges: [] };
    const output = this.computeExpectedOutput(input, problem);

    return {
      id: testId,
      input,
      output,
      category: 'edge',
      difficulty_level: 6,
      explanation: `Graph edge case: ${edgeType}`
    };
  }

  /**
   * Generate generic edge case
   */
  generateGenericEdgeCase(testId, edgeType, problem, constraints) {
    const input = this.generateRandomInput(problem, constraints, 'small');
    const output = this.computeExpectedOutput(input, problem);

    return {
      id: testId,
      input,
      output,
      category: 'edge',
      difficulty_level: 5,
      explanation: `Generic edge case: ${edgeType}`
    };
  }

  /**
   * Generate maximum size test
   */
  generateMaxSizeTest(id, problem, constraints, problemType, maxN) {
    const size = Math.floor(maxN * 0.9); // 90% of max
    const input = this.generateRandomInput(problem, constraints, 'max', size);
    const output = this.computeExpectedOutput(input, problem);

    return {
      id: `perf-max-${id + 1}`,
      input,
      output,
      category: 'performance',
      difficulty_level: 9,
      explanation: `Maximum size test: n=${size}`,
      execution_time_limit: 5000
    };
  }

  /**
   * Generate large random test
   */
  generateLargeRandomTest(id, problem, constraints, problemType, maxN) {
    const size = Math.floor(maxN * this.randomFloat(0.5, 0.9));
    const input = this.generateRandomInput(problem, constraints, 'large', size);
    const output = this.computeExpectedOutput(input, problem);

    return {
      id: `perf-large-${id + 1}`,
      input,
      output,
      category: 'large_input',
      difficulty_level: 8,
      explanation: `Large random input: n=${size}`
    };
  }

  /**
   * Generate worst case test (for algorithm complexity)
   */
  generateWorstCaseTest(id, problem, constraints, problemType, maxN) {
    const size = Math.floor(maxN * 0.8);
    const input = this.generateWorstCaseInput(problem, constraints, problemType, size);
    const output = this.computeExpectedOutput(input, problem);

    return {
      id: `perf-worst-${id + 1}`,
      input,
      output,
      category: 'stress',
      difficulty_level: 10,
      explanation: `Worst case scenario: n=${size}`,
      execution_time_limit: 5000
    };
  }

  /**
   * Generate scalability test
   */
  generateScalabilityTest(id, problem, constraints, problemType, maxN) {
    const size = Math.floor(maxN * this.randomFloat(0.3, 0.7));
    const input = this.generateRandomInput(problem, constraints, 'medium', size);
    const output = this.computeExpectedOutput(input, problem);

    return {
      id: `perf-scale-${id + 1}`,
      input,
      output,
      category: 'performance',
      difficulty_level: 7,
      explanation: `Scalability test: n=${size}`
    };
  }

  // ========== HELPER METHODS ==========

  generateSimpleCase(index, problem) {
    const input = this.generateRandomInput(problem, problem.metadata.constraints, 'small');
    return {
      id: `visible-${index}`,
      input,
      output: this.computeExpectedOutput(input, problem),
      category: 'sanity',
      difficulty_level: 1
    };
  }

  generateEdgeCase(index, problem, constraints, problemType) {
    return this.generateGenericEdgeCase(`hidden-edge-${index + 1}`, 'edge', problem, constraints);
  }

  generateTrapCase(index, problem, constraints, problemType) {
    const input = this.generateRandomInput(problem, constraints, 'medium');
    return {
      id: `hidden-trap-${index + 1}`,
      input,
      output: this.computeExpectedOutput(input, problem),
      category: 'trap',
      difficulty_level: 7
    };
  }

  generateCornerCase(index, problem, constraints, problemType) {
    const input = this.generateRandomInput(problem, constraints, 'small');
    return {
      id: `hidden-corner-${index + 1}`,
      input,
      output: this.computeExpectedOutput(input, problem),
      category: 'corner',
      difficulty_level: 6
    };
  }

  generateRandomCase(index, problem, constraints, problemType) {
    const input = this.generateRandomInput(problem, constraints, 'medium');
    return {
      id: `hidden-random-${index + 1}`,
      input,
      output: this.computeExpectedOutput(input, problem),
      category: 'random',
      difficulty_level: 5
    };
  }

  generateBoundaryCase(index, problem, constraints, problemType) {
    const input = this.generateRandomInput(problem, constraints, 'boundary');
    return {
      id: `edge-boundary-${index + 1}`,
      input,
      output: this.computeExpectedOutput(input, problem),
      category: 'boundary',
      difficulty_level: 6
    };
  }

  generateRandomInput(problem, constraints, size = 'medium', customSize = null) {
    const params = problem.metadata.function_signature.parameters;
    const input = {};

    for (const param of params) {
      if (param.type.includes('array') || param.type.includes('int[]')) {
        const maxN = customSize || this.getSizeForMode(constraints, size);
        const minVal = constraints.min_value || -1000;
        const maxVal = constraints.max_value || 1000;
        input[param.name] = this.generateRandomArray(maxN, minVal, maxVal);
      } else if (param.type === 'string') {
        const maxLen = customSize || this.getSizeForMode(constraints, size);
        input[param.name] = this.generateRandomString(maxLen);
      } else if (param.type === 'int' || param.type === 'number') {
        const minVal = constraints.min_value || 0;
        const maxVal = constraints.max_value || 1000;
        input[param.name] = this.randomInt(minVal, maxVal);
      }
    }

    return input;
  }

  generateWorstCaseInput(problem, constraints, problemType, size) {
    // For sorting: reverse sorted array
    // For search: element at end
    // For DP: maximum state space
    const input = this.generateRandomInput(problem, constraints, 'large', size);
    
    // Reverse arrays for worst case
    Object.keys(input).forEach(key => {
      if (Array.isArray(input[key])) {
        input[key].sort((a, b) => b - a); // Descending order
      }
    });

    return input;
  }

  getSizeForMode(constraints, mode) {
    const maxN = constraints.n || constraints.array_length || constraints.length || 100000;
    
    switch (mode) {
      case 'small': return Math.min(10, maxN);
      case 'medium': return Math.min(100, maxN);
      case 'large': return Math.floor(maxN * 0.5);
      case 'max': return maxN;
      case 'boundary': return Math.floor(maxN * 0.1);
      default: return Math.min(50, maxN);
    }
  }

  generateRandomArray(length, min, max) {
    return Array.from({ length }, () => this.randomInt(min, max));
  }

  generateRandomString(length, mode = 'lowercase') {
    const lowercase = 'abcdefghijklmnopqrstuvwxyz';
    const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const chars = mode === 'uppercase' ? uppercase : 
                  mode === 'mixed' ? lowercase + uppercase : 
                  lowercase;
    
    return Array.from({ length }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  }

  parseInput(inputStr, problem) {
    // Parse example input string to object
    try {
      // Simple parsing for common formats
      if (inputStr.includes('=')) {
        const parts = inputStr.split(',').map(p => p.trim());
        const input = {};
        for (const part of parts) {
          const [key, value] = part.split('=').map(s => s.trim());
          input[key] = JSON.parse(value);
        }
        return input;
      }
      return JSON.parse(inputStr);
    } catch {
      return { input: inputStr };
    }
  }

  parseOutput(outputStr, problem) {
    try {
      return JSON.parse(outputStr);
    } catch {
      return outputStr;
    }
  }

  computeExpectedOutput(input, problem) {
    // Placeholder - in real implementation, execute reference solution
    // For now, return simple outputs based on problem type
    if (problem.title.toLowerCase().includes('two sum')) {
      return [0, 1]; // Dummy
    }
    if (problem.title.toLowerCase().includes('reverse')) {
      return input.s ? input.s.split('').reverse().join('') : [];
    }
    return null; // Will be computed by reference solution
  }

  getMaxConstraint(constraints, problemType) {
    return constraints.n || constraints.array_length || constraints.length || 
           constraints.nodes || constraints.vertices || 100000;
  }

  randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  randomFloat(min, max) {
    return Math.random() * (max - min) + min;
  }
}

module.exports = ComprehensiveTestGenerator;
