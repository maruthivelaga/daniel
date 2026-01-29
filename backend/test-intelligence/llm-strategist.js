/**
 * LLM INTEGRATION LAYER
 * 
 * PHILOSOPHY:
 * - LLM generates TEST STRATEGIES, not raw test cases
 * - Only used for complex problems (hard DP, advanced graphs, complex math)
 * - Strategies are cached to minimize API costs
 * - Structured JSON output via function calling
 * 
 * ARCHITECTURE:
 * 1. Decision Engine: Rules vs LLM routing
 * 2. Prompt Engineering: Structured strategy extraction
 * 3. Response Parser: Convert LLM output to standard strategy format
 * 4. Cache Layer: Redis caching to avoid redundant calls
 * 
 * DESIGN PRINCIPLES:
 * - Cost-aware: Only 30% of problems need LLM
 * - Deterministic output via schema enforcement
 * - Fallback to rules if LLM fails
 * - Human-reviewable strategies before test generation
 */

const OpenAI = require('openai');
const logger = require('../utils/logger');

class LLMStrategist {
  constructor(apiKey, cacheClient = null) {
    this.openai = new OpenAI({ apiKey });
    this.cache = cacheClient; // Redis client for caching strategies
    
    // Model configuration
    this.model = 'gpt-4-turbo-preview'; // Best for structured output
    this.temperature = 0.2; // Low temperature for consistency
    this.maxTokens = 1500; // Strategies are concise

    // Decision thresholds for LLM usage
    this.llmThresholds = {
      difficulty: ['hard'],
      types: ['dynamic-programming', 'graph', 'tree', 'backtracking'],
      minConstraintSize: 1000 // Large input space requires smarter tests
    };
  }

  /**
   * MAIN ENTRY POINT
   * Decide whether to use LLM and generate strategy
   * 
   * @param {Object} metadata - Problem metadata from Understanding Engine
   * @param {Object} rulesStrategy - Fallback strategy from Rules Engine
   * @returns {Object} Test strategy (either LLM or rules-based)
   */
  async generateStrategy(metadata, rulesStrategy) {
    const startTime = Date.now();

    try {
      // 1. Decision: Do we need LLM?
      const needsLLM = this.shouldUseLLM(metadata);

      if (!needsLLM) {
        logger.info(`[LLM] Skipping LLM for ${metadata.title} (rules sufficient)`);
        return {
          ...rulesStrategy,
          source: 'rules',
          llm_used: false
        };
      }

      logger.info(`[LLM] Using LLM for complex problem: ${metadata.title}`);

      // 2. Check cache first
      const cacheKey = `strategy:${metadata._id}`;
      if (this.cache) {
        const cached = await this.cache.get(cacheKey);
        if (cached) {
          logger.info(`[LLM] Cache hit for ${metadata.title}`);
          return JSON.parse(cached);
        }
      }

      // 3. Generate strategy via LLM
      const llmStrategy = await this.callLLM(metadata, rulesStrategy);

      // 4. Merge with rules strategy (LLM enhances, doesn't replace)
      const finalStrategy = this.mergeStrategies(rulesStrategy, llmStrategy);

      // 5. Cache the result
      if (this.cache) {
        await this.cache.setex(cacheKey, 86400 * 7, JSON.stringify(finalStrategy)); // 7 days
        logger.info(`[LLM] Cached strategy for ${metadata.title}`);
      }

      const duration = Date.now() - startTime;
      logger.info(`[LLM] Strategy generated in ${duration}ms (includes API call)`, {
        problem_id: metadata._id,
        cost_estimate: this.estimateCost(llmStrategy),
        source: 'llm'
      });

      return {
        ...finalStrategy,
        source: 'llm',
        llm_used: true,
        generation_time_ms: duration
      };

    } catch (error) {
      logger.error(`[LLM] Strategy generation failed, falling back to rules:`, error);
      return {
        ...rulesStrategy,
        source: 'rules_fallback',
        llm_used: false,
        llm_error: error.message
      };
    }
  }

  /**
   * DECISION ENGINE
   * Determine if problem is complex enough to warrant LLM usage
   */
  shouldUseLLM(metadata) {
    // Check 1: Difficulty
    if (!this.llmThresholds.difficulty.includes(metadata.difficulty?.toLowerCase())) {
      return false;
    }

    // Check 2: Problem type
    const problemType = metadata.enhanced_metadata?.problem_type;
    if (!this.llmThresholds.types.includes(problemType)) {
      return false;
    }

    // Check 3: Constraint complexity
    const maxConstraintSize = this.getMaxConstraintSize(metadata.constraints);
    if (maxConstraintSize < this.llmThresholds.minConstraintSize) {
      return false;
    }

    // Check 4: Multi-dimensional DP (strong signal for LLM)
    if (metadata.description?.match(/two.*dimensional|matrix|grid|2d/i)) {
      return true;
    }

    // Check 5: Advanced graph algorithms
    if (metadata.tags?.some(tag => 
      ['shortest-path', 'minimum-spanning-tree', 'topological-sort', 'strongly-connected-components'].includes(tag)
    )) {
      return true;
    }

    // Default: use LLM for hard problems in complex categories
    return true;
  }

  /**
   * LLM API CALL
   * Use OpenAI function calling for structured output
   */
  async callLLM(metadata, rulesStrategy) {
    const systemPrompt = this.buildSystemPrompt();
    const userPrompt = this.buildUserPrompt(metadata, rulesStrategy);

    const response = await this.openai.chat.completions.create({
      model: this.model,
      temperature: this.temperature,
      max_tokens: this.maxTokens,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      functions: [this.getStrategySchema()],
      function_call: { name: 'generate_test_strategy' }
    });

    // Parse function call response
    const functionCall = response.choices[0].message.function_call;
    const strategy = JSON.parse(functionCall.arguments);

    return strategy;
  }

  /**
   * SYSTEM PROMPT
   * Define LLM role and constraints
   */
  buildSystemPrompt() {
    return `You are a competitive programming expert specializing in TEST STRATEGY design.

YOUR ROLE:
- Analyze coding problems and design comprehensive test strategies
- Focus on EDGE CASES and TRAP CASES that break wrong solutions
- Think like a problem setter, not a problem solver

CRITICAL RULES:
1. Generate TEST STRATEGIES, NOT actual test cases
2. Think about what assumptions developers make wrongly
3. Consider corner cases based on constraints
4. Identify performance killers (TLE-inducing inputs)
5. Output MUST be valid JSON matching the schema

STRATEGY CATEGORIES:
- edge_cases: Boundary conditions, empty inputs, max sizes
- trap_cases: Common mistakes, wrong assumptions, off-by-one errors
- stress_tests: Performance tests at constraint limits
- specific_rules: Problem-specific test patterns

THINK LIKE A TRAP SETTER:
- "What if the input is all zeros?"
- "What if the answer is the entire array?"
- "What breaks a greedy solution but not DP?"
- "What causes integer overflow?"`;
  }

  /**
   * USER PROMPT
   * Provide problem context and ask for strategy
   */
  buildUserPrompt(metadata, rulesStrategy) {
    return `Analyze this competitive programming problem and generate a TEST STRATEGY:

PROBLEM:
Title: ${metadata.title}
Difficulty: ${metadata.difficulty}
Type: ${metadata.enhanced_metadata?.problem_type}

Description:
${metadata.description}

Constraints:
${JSON.stringify(metadata.constraints, null, 2)}

Tags: ${metadata.tags?.join(', ')}

Expected Complexity: ${metadata.enhanced_metadata?.expected_max_complexity}

RULES ENGINE BASELINE:
The rules engine already identified these cases:
${JSON.stringify(rulesStrategy, null, 2)}

YOUR TASK:
1. Review the rules engine baseline
2. Identify ADDITIONAL edge cases specific to this problem
3. Add trap cases that exploit common algorithmic mistakes
4. Suggest stress tests that reveal TLE or memory issues
5. Add problem-specific test patterns not covered by generic rules

Focus on what makes THIS problem unique and tricky.`;
  }

  /**
   * FUNCTION CALLING SCHEMA
   * Define expected JSON structure from LLM
   */
  getStrategySchema() {
    return {
      name: 'generate_test_strategy',
      description: 'Generate a comprehensive test strategy for a coding problem',
      parameters: {
        type: 'object',
        properties: {
          additional_edge_cases: {
            type: 'array',
            description: 'Additional edge cases not covered by rules engine',
            items: {
              type: 'object',
              properties: {
                name: { type: 'string', description: 'Edge case identifier' },
                rationale: { type: 'string', description: 'Why this edge case matters' },
                example_input: { type: 'string', description: 'Example input description' }
              },
              required: ['name', 'rationale']
            }
          },
          additional_trap_cases: {
            type: 'array',
            description: 'Trap cases that exploit common mistakes',
            items: {
              type: 'object',
              properties: {
                name: { type: 'string', description: 'Trap case identifier' },
                wrong_assumption: { type: 'string', description: 'What assumption breaks' },
                correct_approach: { type: 'string', description: 'How to handle correctly' }
              },
              required: ['name', 'wrong_assumption']
            }
          },
          stress_test_recommendations: {
            type: 'array',
            description: 'Stress tests to reveal performance issues',
            items: {
              type: 'object',
              properties: {
                name: { type: 'string', description: 'Stress test identifier' },
                purpose: { type: 'string', description: 'What this test reveals' },
                input_pattern: { type: 'string', description: 'Input pattern description' }
              },
              required: ['name', 'purpose']
            }
          },
          algorithmic_insights: {
            type: 'array',
            description: 'Key insights about the problem\'s algorithmic nature',
            items: { type: 'string' }
          }
        },
        required: ['additional_edge_cases', 'additional_trap_cases', 'stress_test_recommendations']
      }
    };
  }

  /**
   * MERGE STRATEGIES
   * Combine rules-based and LLM strategies
   */
  mergeStrategies(rulesStrategy, llmStrategy) {
    return {
      ...rulesStrategy,
      
      // Add LLM-identified edge cases
      edge_cases: [
        ...rulesStrategy.edge_cases,
        ...llmStrategy.additional_edge_cases.map(e => ({
          name: e.name,
          source: 'llm',
          rationale: e.rationale,
          example: e.example_input
        }))
      ],

      // Add LLM-identified trap cases
      trap_cases: [
        ...rulesStrategy.trap_cases,
        ...llmStrategy.additional_trap_cases.map(t => ({
          name: t.name,
          source: 'llm',
          wrong_assumption: t.wrong_assumption,
          correct_approach: t.correct_approach
        }))
      ],

      // Add LLM stress test recommendations
      stress_tests: [
        ...rulesStrategy.stress_tests,
        ...llmStrategy.stress_test_recommendations.map(s => ({
          name: s.name,
          source: 'llm',
          purpose: s.purpose,
          pattern: s.input_pattern
        }))
      ],

      // Add algorithmic insights
      insights: llmStrategy.algorithmic_insights || []
    };
  }

  /**
   * COST ESTIMATION
   * Calculate approximate API cost
   */
  estimateCost(strategy) {
    // GPT-4 Turbo: $0.01 per 1K input tokens, $0.03 per 1K output tokens
    const inputTokens = 800; // Approximate prompt size
    const outputTokens = 500; // Approximate response size
    
    const cost = (inputTokens / 1000 * 0.01) + (outputTokens / 1000 * 0.03);
    return `$${cost.toFixed(4)}`;
  }

  /**
   * UTILITY: Get max constraint size
   */
  getMaxConstraintSize(constraints) {
    if (!constraints || constraints.length === 0) return 0;

    return Math.max(...constraints.map(c => c.max || 0));
  }
}

module.exports = LLMStrategist;
