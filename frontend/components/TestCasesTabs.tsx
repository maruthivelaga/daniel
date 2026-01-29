'use client';

import { useState } from 'react';
import { CheckCircle2, XCircle, Eye, EyeOff } from 'lucide-react';

interface TestCase {
  id: string;
  input: any;
  output: any;
  explanation?: string;
}

interface TestResult {
  test_id?: string;
  test_number: number;
  input: any;
  expected_output: any;
  actual_output?: any;
  passed: boolean;
  execution_time_ms: number;
  verdict?: string;
  error?: string;
}

interface TestCasesTabsProps {
  visibleTests: TestCase[];
  testResults?: TestResult[];
  isRunning?: boolean;
}

export default function TestCasesTabs({ visibleTests, testResults, isRunning }: TestCasesTabsProps) {
  const [activeTab, setActiveTab] = useState(0);

  if (!visibleTests || visibleTests.length === 0) {
    return (
      <div className="text-center py-8 text-slate-500">
        <Eye className="w-12 h-12 mx-auto mb-3 opacity-50" />
        <p>No test cases available yet</p>
        <p className="text-sm mt-2">Admin needs to configure test cases for this problem</p>
      </div>
    );
  }

  const formatInput = (input: any): string => {
    if (typeof input === 'object') {
      return JSON.stringify(input, null, 2);
    }
    return String(input);
  };

  const formatOutput = (output: any): string => {
    if (typeof output === 'object') {
      return JSON.stringify(output, null, 2);
    }
    return String(output);
  };

  const getTestResult = (index: number): TestResult | undefined => {
    if (!testResults) return undefined;
    return testResults.find(r => r.test_number === index + 1);
  };

  return (
    <div className="space-y-4">
      {/* Tab Headers */}
      <div className="flex gap-2 border-b border-slate-200 overflow-x-auto">
        {visibleTests.map((test, index) => {
          const result = getTestResult(index);
          const hasRun = result !== undefined;
          const passed = result?.passed;

          return (
            <button
              key={test.id || index}
              onClick={() => setActiveTab(index)}
              className={`
                px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors relative
                ${activeTab === index 
                  ? 'text-blue-600 border-b-2 border-blue-600' 
                  : 'text-slate-600 hover:text-slate-900'
                }
              `}
            >
              <div className="flex items-center gap-2">
                <span>Test Case {index + 1}</span>
                {hasRun && !isRunning && (
                  <>
                    {passed ? (
                      <CheckCircle2 className="w-4 h-4 text-green-600" />
                    ) : (
                      <XCircle className="w-4 h-4 text-red-600" />
                    )}
                  </>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="space-y-4">
        {visibleTests.map((test, index) => {
          if (activeTab !== index) return null;

          const result = getTestResult(index);
          const hasRun = result !== undefined;

          return (
            <div key={test.id || index} className="space-y-4">
              {/* Input */}
              <div>
                <h4 className="text-sm font-semibold text-slate-700 mb-2">Input</h4>
                <pre className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-sm overflow-x-auto">
                  <code>{formatInput(test.input)}</code>
                </pre>
              </div>

              {/* Expected Output */}
              <div>
                <h4 className="text-sm font-semibold text-slate-700 mb-2">Expected Output</h4>
                <pre className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-sm overflow-x-auto">
                  <code>{formatOutput(test.output)}</code>
                </pre>
              </div>

              {/* Actual Output (if test has run) */}
              {hasRun && result && (
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <h4 className="text-sm font-semibold text-slate-700">Your Output</h4>
                    {result.passed ? (
                      <span className="flex items-center gap-1 text-xs text-green-600 font-medium">
                        <CheckCircle2 className="w-3 h-3" />
                        Passed
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-xs text-red-600 font-medium">
                        <XCircle className="w-3 h-3" />
                        Failed
                      </span>
                    )}
                  </div>
                  <pre className={`
                    border rounded-lg p-3 text-sm overflow-x-auto
                    ${result.passed 
                      ? 'bg-green-50 border-green-200' 
                      : 'bg-red-50 border-red-200'
                    }
                  `}>
                    <code>{formatOutput(result.actual_output)}</code>
                  </pre>

                  {/* Error message if failed */}
                  {result.error && (
                    <div className="mt-2 bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">
                      <p className="font-semibold">Error:</p>
                      <p className="mt-1 font-mono">{result.error}</p>
                    </div>
                  )}

                  {/* Execution stats */}
                  <div className="mt-2 flex gap-4 text-xs text-slate-600">
                    <span>
                      Runtime: <span className="font-mono font-medium">{result.execution_time_ms}ms</span>
                    </span>
                    {result.verdict && (
                      <span>
                        Verdict: <span className="font-mono font-medium">{result.verdict}</span>
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Explanation (if available) */}
              {test.explanation && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                  <h4 className="text-sm font-semibold text-blue-900 mb-1">Explanation</h4>
                  <p className="text-sm text-blue-800">{test.explanation}</p>
                </div>
              )}

              {/* Hint to run code */}
              {!hasRun && !isRunning && (
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-center">
                  <p className="text-sm text-slate-600">
                    Click <span className="font-semibold">"Run Code"</span> to test your solution against this test case
                  </p>
                </div>
              )}

              {/* Running indicator */}
              {isRunning && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-center">
                  <div className="flex items-center justify-center gap-2">
                    <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                    <p className="text-sm text-blue-700 font-medium">Running tests...</p>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Overall Stats (if tests have run) */}
      {testResults && testResults.length > 0 && !isRunning && (
        <div className="border-t border-slate-200 pt-4">
          <div className="flex items-center justify-between">
            <div className="text-sm">
              <span className="text-slate-600">Test Results: </span>
              <span className="font-semibold">
                {testResults.filter(r => r.passed).length} / {testResults.length} passed
              </span>
            </div>
            <div className="text-xs text-slate-500">
              Total Runtime: {testResults.reduce((sum, r) => sum + (r.execution_time_ms || 0), 0)}ms
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
