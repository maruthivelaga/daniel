/**
 * TEST CASE GENERATION ENGINE
 * 
 * PHILOSOPHY:
 * - Converts TEST STRATEGIES (blueprints) into ACTUAL TEST CASES (inputs + expected outputs)
 * - Code-driven generation based on constraints and problem type
 * - Reference solution execution to get expected outputs
 * - 30% visible (sanity + some edge), 70% hidden (trap + stress)
 * 
 * ARCHITECTURE:
 * 1. Strategy Parser: Read strategy JSON from Rules/LLM
 * 2. Input Generators: Create test inputs for each category
 * 3. Reference Executor: Run reference solution → expected output
 * 4. Test Assembler: Combine input + expected + metadata
 * 5. Visibility Splitter: 30% visible, 70% hidden
 * 
 * DESIGN PRINCIPLES:
 * - Constraint-aware generation (respect min/max bounds)
 * - Deterministic with seed (same strategy → same tests)
 * - Problem-type specific generators
 * - Performance-conscious (generate stress tests efficiently)
 */

const logger = require('../utils/logger');

class TestGenerator {
  constructor() {
    // Random seed for deterministic generation
    this.seed = 42;
    
    // Generator registry: category → generator function
    this.edgeCaseGenerators = {
      // Array edge cases
      empty_array: this.generateEmptyArray.bind(this),
      single_element: this.generateSingleElement.bind(this),
      two_elements: this.generateTwoElements.bind(this),
      all_same_elements: this.generateAllSame.bind(this),
      all_different_elements: this.generateAllDifferent.bind(this),
      max_size_array: this.generateMaxSize.bind(this),
      near_max_size: this.generateNearMaxSize.bind(this),
      min_value_elements: this.generateMinValue.bind(this),
      max_value_elements: this.generateMaxValue.bind(this),
      negative_numbers: this.generateNegatives.bind(this),
      mixed_positive_negative: this.generateMixed.bind(this),
      
      // String edge cases
      empty_string: this.generateEmptyString.bind(this),
      single_character: this.generateSingleChar.bind(this),
      all_same_character: this.generateAllSameChar.bind(this),
      max_length_string: this.generateMaxLengthString.bind(this),
      
      // Graph/Tree edge cases
      single_node: this.generateSingleNode.bind(this),
      disconnected_components: this.generateDisconnected.bind(this),
      linear_chain: this.generateLinearChain.bind(this),
      
      // Numeric edge cases
      zero: this.generateZero.bind(this),
      one: this.generateOne.bind(this),
      negative_number: this.generateNegativeNumber.bind(this)
    };
    
    // Trap case generators
    this.trapCaseGenerators = {
      integer_overflow: this.generateIntOverflow.bind(this),
      off_by_one: this.generateOffByOne.bind(this),
      null_pointer: this.generateNullCase.bind(this),
      case_sensitivity: this.generateCaseSensitive.bind(this)
    };
    
    // Stress test generators
    this.stressTestGenerators = {
      max_n_random_elements: this.generateMaxRandom.bind(this),
      max_n_sorted: this.generateMaxSorted.bind(this),
      max_n_reverse_sorted: this.generateMaxReverseSorted.bind(this),
      max_constraint: this.generateMaxConstraint.bind(this)
    };
  }
  
  /**
   * MAIN ENTRY POINT
   * Generate all test cases from a strategy
   * 
   * @param {Object} strategy - Strategy from Rules/LLM engine
   * @param {Object} problemMetadata - Problem metadata (constraints, type, etc.)
   * @param {Function} referenceSolution - Function to execute for expected output
   * @returns {Object} Complete test suite
   */
  async generateTestSuite(strategy, problemMetadata, referenceSolution = null) {
    const startTime = Date.now();
    
    try {
      logger.info(`[TestGenerator] Generating test suite for: ${problemMetadata.title}`);
      
      const tests = [];
      
      // 1. Generate sanity tests (example cases from problem)
      const sanityTests = this.generateSanityTests(problemMetadata);
      tests.push(...sanityTests);
      
      // 2. Generate edge case tests
      for (const edgeCase of strategy.edge_cases) {
        const caseName = typeof edgeCase === 'string' ? edgeCase : edgeCase.name;
        const test = await this.generateEdgeTest(caseName, problemMetadata, referenceSolution);
        if (test) tests.push(test);
      }
      
      // 3. Generate trap case tests
      for (const trapCase of strategy.trap_cases) {
        const caseName = typeof trapCase === 'string' ? trapCase : trapCase.name;
        const test = await this.generateTrapTest(caseName, problemMetadata, referenceSolution);
        if (test) tests.push(test);
      }
      
      // 4. Generate stress tests
      for (const stressTest of strategy.stress_tests) {
        const testName = typeof stressTest === 'string' ? stressTest : stressTest.name;
        const test = await this.generateStressTest(testName, problemMetadata, referenceSolution);
        if (test) tests.push(test);
      }
      
      // 5. Split into visible/hidden (30%/70%)
      const { visible, hidden } = this.splitVisibleHidden(tests, strategy.distribution);
      
      const duration = Date.now() - startTime;
      logger.info(`[TestGenerator] Generated ${tests.length} tests in ${duration}ms`, {
        problem_id: problemMetadata._id,
        visible: visible.length,
        hidden: hidden.length
      });
      
      return {
        problem_id: problemMetadata._id,
        total_tests: tests.length,
        visible_tests: visible,
        hidden_tests: hidden,
        metadata: {
          generated_at: new Date(),
          strategy_source: strategy.source,
          generation_time_ms: duration
        }
      };
      
    } catch (error) {
      logger.error(`[TestGenerator] Test generation failed:`, error);
      throw error;
    }
  }
  
  /**
   * GENERATE HIDDEN TESTS ONLY
   * 
   * Used when visible tests are already from examples
   * Generates comprehensive hidden test suite
   * 
   * @param {Object} strategy - Test generation strategy
   * @param {Object} problem - Problem document from DB
   * @param {Array} visibleTests - Already generated visible tests
   * @returns {Array} Array of hidden test cases
   */
  async generateHiddenTests(strategy, problem, visibleTests = []) {
    try {
      logger.info(`[TestGenerator] Generating hidden tests for: ${problem.problem_id}`);
      
      const hiddenTests = [];
      const problemMetadata = {
        ...problem.metadata,
        title: problem.title,
        problem_id: problem.problem_id,
        _id: problem._id,
        examples: problem.description.examples
      };
      
      // 1. Generate edge case tests
      const edgeCases = strategy.edge_cases || [
        'empty_array', 'single_element', 'two_elements', 
        'all_same_elements', 'max_size_array',
        'min_value_elements', 'max_value_elements'
      ];
      
      for (const edgeCase of edgeCases) {
        const caseName = typeof edgeCase === 'string' ? edgeCase : edgeCase.name;
        const test = await this.generateEdgeTest(caseName, problemMetadata, null);
        
        if (test && !test.visible) {  // Only add if marked as hidden
          hiddenTests.push({
            id: `edge-${hiddenTests.length + 1}`,
            input: test.input,
            output: test.expected || test.input,  // Fallback if no expected
            explanation: test.explanation,
            category: 'edge',
            breaks: [`Tests ${caseName} handling`]
          });
        }
      }
      
      // 2. Generate trap case tests
      const trapCases = strategy.trap_cases || [
        'integer_overflow', 'off_by_one'
      ];
      
      for (const trapCase of trapCases) {
        const caseName = typeof trapCase === 'string' ? trapCase : trapCase.name;
        const test = await this.generateTrapTest(caseName, problemMetadata, null);
        
        if (test) {
          hiddenTests.push({
            id: `trap-${hiddenTests.length + 1}`,
            input: test.input,
            output: test.expected || test.input,
            explanation: test.explanation,
            category: 'trap',
            breaks: [`Catches incorrect ${caseName} handling`]
          });
        }
      }
      
      // 3. Generate stress tests
      const stressTests = strategy.stress_tests || [
        'max_n_random_elements', 'max_n_sorted'
      ];
      
      for (const stressTest of stressTests) {
        const testName = typeof stressTest === 'string' ? stressTest : stressTest.name;
        const test = await this.generateStressTest(testName, problemMetadata, null);
        
        if (test) {
          hiddenTests.push({
            id: `stress-${hiddenTests.length + 1}`,
            input: test.input,
            output: test.expected || test.input,
            explanation: test.explanation,
            category: 'stress',
            breaks: ['Tests performance and scalability']
          });
        }
      }
      
      // Ensure we have at least 10 hidden tests
      while (hiddenTests.length < 10) {
        // Generate random edge cases until we have enough
        const randomEdgeCase = edgeCases[hiddenTests.length % edgeCases.length];
        const test = await this.generateEdgeTest(randomEdgeCase, problemMetadata, null);
        
        if (test) {
          hiddenTests.push({
            id: `generated-${hiddenTests.length + 1}`,
            input: test.input,
            output: test.expected || test.input,
            explanation: test.explanation || 'Additional test case',
            category: 'edge',
            breaks: ['Additional coverage']
          });
        } else {
          break;  // Can't generate more
        }
      }
      
      logger.info(`[TestGenerator] Generated ${hiddenTests.length} hidden tests`);
      
      return hiddenTests;
      
    } catch (error) {
      logger.error(`[TestGenerator] Hidden test generation failed:`, error);
      throw error;
    }
  }
  
  /**
   * SANITY TESTS
   * Use examples from problem description
   */
  generateSanityTests(problemMetadata) {
    const tests = [];
    
    if (problemMetadata.examples && problemMetadata.examples.length > 0) {
      problemMetadata.examples.forEach((example, idx) => {
        tests.push({
          id: `sanity_${idx + 1}`,
          category: 'sanity',
          input: example.input,
          expected: example.output,
          explanation: example.explanation || 'Example from problem description',
          visible: true
        });
      });
    }
    
    return tests;
  }
  
  /**
   * EDGE CASE GENERATION
   */
  async generateEdgeTest(caseName, problemMetadata, referenceSolution) {
    const generator = this.edgeCaseGenerators[caseName];
    
    if (!generator) {
      logger.warn(`[TestGenerator] No generator for edge case: ${caseName}`);
      return null;
    }
    
    try {
      const input = generator(problemMetadata);
      const expected = referenceSolution ? await this.executeReference(referenceSolution, input) : null;
      
      return {
        id: `edge_${caseName}`,
        category: 'edge',
        name: caseName,
        input: input,
        expected: expected,
        explanation: this.getEdgeCaseExplanation(caseName),
        visible: this.shouldBeVisible(caseName)
      };
    } catch (error) {
      logger.error(`[TestGenerator] Failed to generate edge case ${caseName}:`, error);
      return null;
    }
  }
  
  /**
   * TRAP CASE GENERATION
   */
  async generateTrapTest(caseName, problemMetadata, referenceSolution) {
    const generator = this.trapCaseGenerators[caseName];
    
    if (!generator) {
      // Fallback: use edge case generator if trap generator doesn't exist
      return this.generateEdgeTest(caseName, problemMetadata, referenceSolution);
    }
    
    try {
      const input = generator(problemMetadata);
      const expected = referenceSolution ? await this.executeReference(referenceSolution, input) : null;
      
      return {
        id: `trap_${caseName}`,
        category: 'trap',
        name: caseName,
        input: input,
        expected: expected,
        explanation: this.getTrapCaseExplanation(caseName),
        visible: false  // Trap cases are always hidden
      };
    } catch (error) {
      logger.error(`[TestGenerator] Failed to generate trap case ${caseName}:`, error);
      return null;
    }
  }
  
  /**
   * STRESS TEST GENERATION
   */
  async generateStressTest(testName, problemMetadata, referenceSolution) {
    const generator = this.stressTestGenerators[testName];
    
    if (!generator) {
      logger.warn(`[TestGenerator] No generator for stress test: ${testName}`);
      return null;
    }
    
    try {
      const input = generator(problemMetadata);
      const expected = referenceSolution ? await this.executeReference(referenceSolution, input) : null;
      
      return {
        id: `stress_${testName}`,
        category: 'stress',
        name: testName,
        input: input,
        expected: expected,
        explanation: this.getStressTestExplanation(testName),
        visible: false  // Stress tests are always hidden
      };
    } catch (error) {
      logger.error(`[TestGenerator] Failed to generate stress test ${testName}:`, error);
      return null;
    }
  }
  
  /**
   * ==================== EDGE CASE GENERATORS ====================
   */
  
  generateEmptyArray(metadata) {
    return this.wrapInput(metadata, { nums: [] });
  }
  
  generateSingleElement(metadata) {
    const constraint = this.findConstraint(metadata, 'nums[i]', 'arr[i]');
    const value = constraint ? constraint.min || 0 : 1;
    return this.wrapInput(metadata, { nums: [value] });
  }
  
  generateTwoElements(metadata) {
    const constraint = this.findConstraint(metadata, 'nums[i]', 'arr[i]');
    const value1 = constraint ? constraint.min || 0 : 1;
    const value2 = constraint ? constraint.max || 10 : 2;
    return this.wrapInput(metadata, { nums: [value1, value2] });
  }
  
  generateAllSame(metadata) {
    const sizeConstraint = this.findConstraint(metadata, 'nums.length', 'array_length');
    const valueConstraint = this.findConstraint(metadata, 'nums[i]', 'arr[i]');
    
    const size = Math.min(sizeConstraint?.max || 100, 100);
    const value = valueConstraint?.min || 1;
    
    return this.wrapInput(metadata, { nums: Array(size).fill(value) });
  }
  
  generateAllDifferent(metadata) {
    const sizeConstraint = this.findConstraint(metadata, 'nums.length', 'array_length');
    const size = Math.min(sizeConstraint?.max || 100, 100);
    
    return this.wrapInput(metadata, { nums: Array.from({ length: size }, (_, i) => i) });
  }
  
  generateMaxSize(metadata) {
    const sizeConstraint = this.findConstraint(metadata, 'nums.length', 'array_length', 'n');
    const valueConstraint = this.findConstraint(metadata, 'nums[i]', 'arr[i]');
    
    const size = sizeConstraint?.max || 1000;
    const maxValue = valueConstraint?.max || 1000;
    
    const nums = Array.from({ length: size }, () => this.randomInt(0, maxValue));
    return this.wrapInput(metadata, { nums });
  }
  
  generateNearMaxSize(metadata) {
    const sizeConstraint = this.findConstraint(metadata, 'nums.length', 'array_length', 'n');
    const valueConstraint = this.findConstraint(metadata, 'nums[i]', 'arr[i]');
    
    const size = Math.max((sizeConstraint?.max || 1000) - 1, 1);
    const maxValue = valueConstraint?.max || 1000;
    
    const nums = Array.from({ length: size }, () => this.randomInt(0, maxValue));
    return this.wrapInput(metadata, { nums });
  }
  
  generateMinValue(metadata) {
    const constraint = this.findConstraint(metadata, 'nums[i]', 'arr[i]');
    const minValue = constraint?.min || 0;
    
    return this.wrapInput(metadata, { nums: [minValue, minValue, minValue] });
  }
  
  generateMaxValue(metadata) {
    const constraint = this.findConstraint(metadata, 'nums[i]', 'arr[i]');
    const maxValue = constraint?.max || 1000;
    
    return this.wrapInput(metadata, { nums: [maxValue, maxValue, maxValue] });
  }
  
  generateNegatives(metadata) {
    const constraint = this.findConstraint(metadata, 'nums[i]', 'arr[i]');
    const minValue = constraint?.min || -1000;
    
    return this.wrapInput(metadata, { nums: [minValue, minValue + 1, minValue + 2] });
  }
  
  generateMixed(metadata) {
    const constraint = this.findConstraint(metadata, 'nums[i]', 'arr[i]');
    const minValue = constraint?.min || -1000;
    const maxValue = constraint?.max || 1000;
    
    return this.wrapInput(metadata, { nums: [minValue, 0, maxValue] });
  }
  
  // String generators
  generateEmptyString(metadata) {
    return this.wrapInput(metadata, { s: '' });
  }
  
  generateSingleChar(metadata) {
    return this.wrapInput(metadata, { s: 'a' });
  }
  
  generateAllSameChar(metadata) {
    const constraint = this.findConstraint(metadata, 's.length', 'string_length');
    const length = Math.min(constraint?.max || 100, 100);
    
    return this.wrapInput(metadata, { s: 'a'.repeat(length) });
  }
  
  generateMaxLengthString(metadata) {
    const constraint = this.findConstraint(metadata, 's.length', 'string_length');
    const length = constraint?.max || 1000;
    
    const chars = 'abcdefghijklmnopqrstuvwxyz';
    const s = Array.from({ length }, () => chars[this.randomInt(0, chars.length - 1)]).join('');
    
    return this.wrapInput(metadata, { s });
  }
  
  // Graph generators
  generateSingleNode(metadata) {
    return this.wrapInput(metadata, { n: 1, edges: [] });
  }
  
  generateDisconnected(metadata) {
    return this.wrapInput(metadata, { n: 4, edges: [[0, 1], [2, 3]] });
  }
  
  generateLinearChain(metadata) {
    const constraint = this.findConstraint(metadata, 'n', 'nodes');
    const n = Math.min(constraint?.max || 10, 10);
    const edges = Array.from({ length: n - 1 }, (_, i) => [i, i + 1]);
    
    return this.wrapInput(metadata, { n, edges });
  }
  
  // Numeric generators
  generateZero(metadata) {
    return this.wrapInput(metadata, { n: 0 });
  }
  
  generateOne(metadata) {
    return this.wrapInput(metadata, { n: 1 });
  }
  
  generateNegativeNumber(metadata) {
    const constraint = this.findConstraint(metadata, 'n');
    const minValue = constraint?.min || -1000;
    
    return this.wrapInput(metadata, { n: minValue });
  }
  
  /**
   * ==================== TRAP CASE GENERATORS ====================
   */
  
  generateIntOverflow(metadata) {
    const constraint = this.findConstraint(metadata, 'nums[i]', 'arr[i]');
    const maxValue = constraint?.max || 1000000000;
    
    // Create array that will overflow when summed
    return this.wrapInput(metadata, { nums: [maxValue, maxValue, maxValue] });
  }
  
  generateOffByOne(metadata) {
    const constraint = this.findConstraint(metadata, 'nums.length', 'n');
    const size = constraint?.max || 1000;
    
    // Generate array where answer is at last index (tests off-by-one)
    const nums = Array.from({ length: size }, (_, i) => i);
    return this.wrapInput(metadata, { nums, target: size - 1 });
  }
  
  generateNullCase(metadata) {
    return this.wrapInput(metadata, { s: null });
  }
  
  generateCaseSensitive(metadata) {
    return this.wrapInput(metadata, { s: 'AaBbCc' });
  }
  
  /**
   * ==================== STRESS TEST GENERATORS ====================
   */
  
  generateMaxRandom(metadata) {
    const sizeConstraint = this.findConstraint(metadata, 'nums.length', 'array_length', 'n');
    const valueConstraint = this.findConstraint(metadata, 'nums[i]', 'arr[i]');
    
    const size = sizeConstraint?.max || 10000;
    const maxValue = valueConstraint?.max || 1000000;
    
    const nums = Array.from({ length: size }, () => this.randomInt(0, maxValue));
    return this.wrapInput(metadata, { nums });
  }
  
  generateMaxSorted(metadata) {
    const sizeConstraint = this.findConstraint(metadata, 'nums.length', 'array_length', 'n');
    const size = sizeConstraint?.max || 10000;
    
    const nums = Array.from({ length: size }, (_, i) => i);
    return this.wrapInput(metadata, { nums });
  }
  
  generateMaxReverseSorted(metadata) {
    const sizeConstraint = this.findConstraint(metadata, 'nums.length', 'array_length', 'n');
    const size = sizeConstraint?.max || 10000;
    
    const nums = Array.from({ length: size }, (_, i) => size - i - 1);
    return this.wrapInput(metadata, { nums });
  }
  
  generateMaxConstraint(metadata) {
    // Generic max constraint test
    const constraints = metadata.constraints || [];
    const inputs = {};
    
    constraints.forEach(c => {
      if (c.variable && c.max !== undefined) {
        inputs[c.variable] = c.max;
      }
    });
    
    return inputs;
  }
  
  /**
   * ==================== HELPER METHODS ====================
   */
  
  /**
   * Wrap input based on problem's function signature
   */
  wrapInput(metadata, inputObj) {
    // If problem has function signature, use parameter names
    if (metadata.enhanced_metadata?.function_signature?.parameters) {
      const params = metadata.enhanced_metadata.function_signature.parameters;
      const wrappedInput = {};
      
      params.forEach((param, idx) => {
        const key = Object.keys(inputObj)[idx] || param.name;
        wrappedInput[param.name] = inputObj[key] !== undefined ? inputObj[key] : inputObj[Object.keys(inputObj)[0]];
      });
      
      return wrappedInput;
    }
    
    // Otherwise, return as-is
    return inputObj;
  }
  
  /**
   * Find constraint by variable name
   */
  findConstraint(metadata, ...possibleNames) {
    if (!metadata.constraints) return null;
    
    for (const constraint of metadata.constraints) {
      if (possibleNames.some(name => constraint.variable?.includes(name))) {
        return constraint;
      }
    }
    
    return null;
  }
  
  /**
   * Execute reference solution to get expected output
   */
  async executeReference(referenceSolution, input) {
    try {
      const result = await referenceSolution(input);
      return result;
    } catch (error) {
      logger.error(`[TestGenerator] Reference solution failed:`, error);
      return null;
    }
  }
  
  /**
   * Split tests into visible (30%) and hidden (70%)
   */
  splitVisibleHidden(tests, distribution) {
    const visible = [];
    const hidden = [];
    
    tests.forEach(test => {
      if (test.visible === true || test.category === 'sanity') {
        visible.push(test);
      } else {
        hidden.push(test);
      }
    });
    
    // If distribution specified, enforce ratios
    if (distribution) {
      const totalVisible = distribution.visible || Math.ceil(tests.length * 0.3);
      const totalHidden = distribution.hidden || Math.floor(tests.length * 0.7);
      
      // Trim if needed
      return {
        visible: visible.slice(0, totalVisible),
        hidden: hidden.slice(0, totalHidden)
      };
    }
    
    return { visible, hidden };
  }
  
  /**
   * Determine if edge case should be visible
   */
  shouldBeVisible(caseName) {
    const alwaysVisible = ['empty_array', 'empty_string', 'single_element', 'zero', 'one'];
    return alwaysVisible.includes(caseName);
  }
  
  /**
   * Generate explanations for test cases
   */
  getEdgeCaseExplanation(caseName) {
    const explanations = {
      empty_array: 'Empty input - base case',
      single_element: 'Minimal valid input',
      max_size_array: 'Maximum size constraint test',
      negative_numbers: 'Tests handling of negative values',
      integer_overflow: 'Tests integer overflow handling'
    };
    
    return explanations[caseName] || `Edge case: ${caseName}`;
  }
  
  getTrapCaseExplanation(caseName) {
    const explanations = {
      integer_overflow: 'Sum of large numbers causes overflow',
      off_by_one: 'Tests correct index boundaries',
      null_pointer: 'Tests null/undefined handling',
      case_sensitivity: 'Tests case-sensitive operations'
    };
    
    return explanations[caseName] || `Trap case: ${caseName}`;
  }
  
  getStressTestExplanation(testName) {
    const explanations = {
      max_n_random_elements: 'Maximum size with random data - performance test',
      max_n_sorted: 'Maximum size with sorted data',
      max_n_reverse_sorted: 'Maximum size with reverse sorted data - worst case'
    };
    
    return explanations[testName] || `Stress test: ${testName}`;
  }
  
  /**
   * Seeded random number generator (deterministic)
   */
  randomInt(min, max) {
    this.seed = (this.seed * 9301 + 49297) % 233280;
    const rnd = this.seed / 233280;
    return Math.floor(min + rnd * (max - min + 1));
  }
}

module.exports = TestGenerator;
