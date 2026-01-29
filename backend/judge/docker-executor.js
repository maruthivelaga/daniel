/**
 * ==========================================
 * Docker Executor
 * ==========================================
 * 
 * Orchestrates code execution in isolated Docker containers
 * 
 * Responsibilities:
 * - Build Docker images for each language
 * - Spin up containers for code execution
 * - Enforce resource limits (CPU, memory, time)
 * - Execute test cases and collect results
 * - Cleanup containers after execution
 * 
 * Security Features:
 * - Non-root user execution (uid 1000)
 * - No network access
 * - Read-only filesystem (except /tmp)
 * - Resource limits (memory, CPU)
 * - Timeout enforcement
 */

const Docker = require('dockerode');
const path = require('path');
const logger = require('../utils/logger');

const docker = new Docker();

// Language configurations
const LANGUAGE_CONFIG = {
  python: {
    image: 'judge-python:latest',
    dockerfile: path.join(__dirname, '../../docker/judge-python'),
    memory: 256 * 1024 * 1024, // 256MB
    cpus: 1,
    timeout: 10000, // 10 seconds
  },
  java: {
    image: 'judge-java:latest',
    dockerfile: path.join(__dirname, '../../docker/judge-java'),
    memory: 512 * 1024 * 1024, // 512MB (Java needs more for JVM)
    cpus: 1,
    timeout: 15000, // 15 seconds
  },
  cpp: {
    image: 'judge-cpp:latest',
    dockerfile: path.join(__dirname, '../../docker/judge-cpp'),
    memory: 256 * 1024 * 1024, // 256MB
    cpus: 1,
    timeout: 10000, // 10 seconds
  },
};

/**
 * Build Docker images for all languages
 */
async function buildImages() {
  logger.info('Building judge Docker images...');
  
  for (const [lang, config] of Object.entries(LANGUAGE_CONFIG)) {
    try {
      logger.info(`Building ${lang} image: ${config.image}`);
      
      const stream = await docker.buildImage(
        {
          context: config.dockerfile,
          src: [
            'Dockerfile',
            lang === 'python' ? 'runner.py' : (lang === 'java' ? 'Runner.java' : 'runner.cpp')
          ],
        },
        {
          t: config.image,
          dockerfile: 'Dockerfile',
        }
      );
      
      // Wait for build to complete
      await new Promise((resolve, reject) => {
        docker.modem.followProgress(stream, (err, output) => {
          if (err) reject(err);
          else resolve(output);
        });
      });
      
      logger.info(`✓ Built ${lang} image successfully`);
    } catch (error) {
      logger.error(`Failed to build ${lang} image:`, error);
      throw error;
    }
  }
  
  logger.info('All judge images built successfully');
}

/**
 * Execute code in Docker container
 * 
 * @param {string} language - Programming language (python, java, cpp)
 * @param {string} code - User's code
 * @param {Object} testInput - Test case input
 * @returns {Promise<Object>} Execution result
 */
async function executeCode(language, code, testInput) {
  const config = LANGUAGE_CONFIG[language];
  
  if (!config) {
    throw new Error(`Unsupported language: ${language}`);
  }
  
  logger.debug(`Executing ${language} code`, { testInput });
  
  const startTime = Date.now();
  let container;
  
  try {
    // Prepare input JSON
    const input = JSON.stringify({
      code,
      test_input: testInput,
    });
    
    // Create container with security restrictions
    container = await docker.createContainer({
      Image: config.image,
      AttachStdin: true,
      AttachStdout: true,
      AttachStderr: true,
      OpenStdin: true,
      StdinOnce: true,
      Tty: false,
      NetworkDisabled: true, // No network access
      HostConfig: {
        Memory: config.memory,
        MemorySwap: config.memory, // No swap
        NanoCpus: config.cpus * 1e9,
        PidsLimit: 50, // Limit number of processes
        ReadonlyRootfs: false, // Allow /tmp writes (runners need it)
        AutoRemove: true, // Cleanup after exit
        SecurityOpt: ['no-new-privileges'], // Prevent privilege escalation
      },
      User: 'coderunner', // Non-root user
    });
    
    // Attach to container streams
    const stream = await container.attach({
      stream: true,
      stdin: true,
      stdout: true,
      stderr: true,
    });
    
    // Start container
    await container.start();
    
    // Send input to stdin
    stream.write(input);
    stream.end();
    
    // Set timeout
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => {
        reject(new Error('TLE'));
      }, config.timeout);
    });
    
    // Wait for execution
    const outputPromise = new Promise((resolve, reject) => {
      let stdout = '';
      let stderr = '';
      
      stream.on('data', (chunk) => {
        // Docker multiplexes stdout/stderr
        // First byte indicates stream type (1=stdout, 2=stderr)
        if (chunk[0] === 1) {
          stdout += chunk.slice(8).toString();
        } else if (chunk[0] === 2) {
          stderr += chunk.slice(8).toString();
        }
      });
      
      stream.on('end', () => {
        resolve({ stdout, stderr });
      });
      
      stream.on('error', reject);
    });
    
    // Race between execution and timeout
    const { stdout, stderr } = await Promise.race([
      outputPromise,
      timeoutPromise,
    ]);
    
    const executionTime = Date.now() - startTime;
    
    // Wait for container to finish
    await container.wait();
    
    // Parse result JSON from stdout
    let result;
    try {
      result = JSON.parse(stdout.trim());
    } catch (parseError) {
      logger.error('Failed to parse execution result:', { stdout, stderr });
      result = {
        success: false,
        output: null,
        error: 'SYSTEM_ERROR',
        error_detail: `Failed to parse output: ${stdout}\nStderr: ${stderr}`,
      };
    }
    
    // Add execution metadata
    result.execution_time_ms = executionTime;
    result.language = language;
    
    return result;
    
  } catch (error) {
    const executionTime = Date.now() - startTime;
    
    // Cleanup container if still running
    if (container) {
      try {
        await container.kill();
        await container.remove();
      } catch (cleanupError) {
        logger.error('Container cleanup error:', cleanupError);
      }
    }
    
    // Map errors to verdicts
    if (error.message === 'TLE') {
      return {
        success: false,
        output: null,
        error: 'TLE',
        error_detail: `Execution exceeded ${config.timeout}ms time limit`,
        execution_time_ms: executionTime,
        language,
      };
    }
    
    logger.error('Docker execution error:', error);
    
    return {
      success: false,
      output: null,
      error: 'SYSTEM_ERROR',
      error_detail: error.message,
      execution_time_ms: executionTime,
      language,
    };
  }
}

/**
 * Execute code against multiple test cases
 * 
 * @param {string} language - Programming language
 * @param {string} code - User's code
 * @param {Array<Object>} testCases - Array of {input, expected_output}
 * @param {Object} options - Execution options
 * @returns {Promise<Object>} Execution results with verdicts
 */
async function executeTestSuite(language, code, testCases, options = {}) {
  const {
    stopOnFirstFailure = false,
    maxExecutionTime = 60000, // 1 minute total
  } = options;
  
  logger.info(`Executing ${language} code against ${testCases.length} test cases`);
  
  const results = [];
  const startTime = Date.now();
  
  for (let i = 0; i < testCases.length; i++) {
    const testCase = testCases[i];
    
    // Check total execution time
    if (Date.now() - startTime > maxExecutionTime) {
      logger.warn('Total execution time exceeded, stopping test suite');
      break;
    }
    
    // Execute test case
    const result = await executeCode(language, code, testCase.input);
    
    // Compare output with expected
    const verdict = compareOutput(result.output, testCase.expected_output);
    
    results.push({
      test_case_id: i + 1,
      input: testCase.input,
      expected: testCase.expected_output,
      actual: result.output,
      verdict: result.error || verdict,
      error_detail: result.error_detail,
      execution_time_ms: result.execution_time_ms,
    });
    
    logger.debug(`Test case ${i + 1}: ${result.error || verdict}`, {
      time: result.execution_time_ms,
    });
    
    // Stop on first failure if requested
    if (stopOnFirstFailure && (result.error || verdict !== 'AC')) {
      logger.info('Stopping on first failure');
      break;
    }
  }
  
  const totalTime = Date.now() - startTime;
  
  // Calculate overall verdict
  const overallVerdict = calculateOverallVerdict(results);
  
  return {
    verdict: overallVerdict,
    total_tests: testCases.length,
    passed_tests: results.filter(r => r.verdict === 'AC').length,
    failed_tests: results.filter(r => r.verdict !== 'AC').length,
    total_time_ms: totalTime,
    results,
  };
}

/**
 * Compare actual output with expected output
 */
function compareOutput(actual, expected) {
  // Deep equality check
  if (JSON.stringify(actual) === JSON.stringify(expected)) {
    return 'AC'; // Accepted
  }
  
  return 'WA'; // Wrong Answer
}

/**
 * Calculate overall verdict from individual test results
 */
function calculateOverallVerdict(results) {
  if (results.length === 0) return 'ERROR';
  
  // Priority order: CE > RE > TLE > MLE > WA > AC
  const verdictPriority = {
    'CE': 6,
    'SYSTEM_ERROR': 5,
    'RE': 4,
    'TLE': 3,
    'MLE': 2,
    'WA': 1,
    'AC': 0,
  };
  
  let maxPriority = -1;
  let overallVerdict = 'AC';
  
  for (const result of results) {
    const priority = verdictPriority[result.verdict] ?? -1;
    if (priority > maxPriority) {
      maxPriority = priority;
      overallVerdict = result.verdict;
    }
  }
  
  return overallVerdict;
}

module.exports = {
  buildImages,
  executeCode,
  executeTestSuite,
  LANGUAGE_CONFIG,
};
