'use client';

import { useQuery, useMutation } from '@tanstack/react-query';
import { getProblem, testCode, submitCode, runCode } from '@/lib/api';
import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Play, Send, Loader2, CheckCircle2, XCircle, Bookmark, Clock } from 'lucide-react';
import { cn, getDifficultyColor, getVerdictColor, formatTime } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';
import { useBookmarksStore } from '@/store/bookmarksStore';
import TestCasesTabs from '@/components/TestCasesTabs';
import CodeEditor from '@/components/CodeEditor';

const LANGUAGE_TEMPLATES: Record<string, string> = {
  python: `def solution(nums, target):
    # Write your code here
    pass
`,
  java: `class Solution {
    public int[] solution(int[] nums, int target) {
        // Write your code here
        return new int[]{};
    }
}`,
  cpp: `#include <vector>
using namespace std;

class Solution {
public:
    vector<int> solution(vector<int>& nums, int target) {
        // Write your code here
        return {};
    }
};`,
};

export default function ProblemPage() {
  const params = useParams();
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const { isBookmarked, toggleBookmark } = useBookmarksStore();
  const problemId = params.id as string;

  const [language, setLanguage] = useState('python');
  const [code, setCode] = useState(LANGUAGE_TEMPLATES.python);
  const [testResult, setTestResult] = useState<any>(null);
  const [runResult, setRunResult] = useState<any>(null);
  const [submissionResult, setSubmissionResult] = useState<any>(null);
  const [showHints, setShowHints] = useState(false);
  const [revealedHints, setRevealedHints] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const [hasSolved, setHasSolved] = useState(false);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);

  // Timer effect
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (timerRunning) {
      interval = setInterval(() => {
        setElapsedTime((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [timerRunning]);

  // Start timer when component mounts
  useEffect(() => {
    setTimerRunning(true);
    return () => setTimerRunning(false);
  }, []);

  const formatElapsedTime = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    if (hrs > 0) {
      return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const { data: problem, isLoading } = useQuery({
    queryKey: ['problem', problemId],
    queryFn: () => getProblem(problemId),
  });

  const testMutation = useMutation({
    mutationFn: () => testCode({ problemId, code, language }),
    onSuccess: (data) => {
      setTestResult(data);
      setRunResult(null);
      setSubmissionResult(null);
    },
  });

  const runMutation = useMutation({
    mutationFn: () => runCode({ problemId, code, language }),
    onSuccess: (data) => {
      setRunResult(data);
      setTestResult(null);
      setSubmissionResult(null);
    },
  });

  const submitMutation = useMutation({
    mutationFn: () => submitCode({ problemId, code, language }),
    onSuccess: (data) => {
      setSubmissionResult(data);
      setTestResult(null);
      setRunResult(null);
      // Check if user solved the problem
      if (data.verdict?.code === 'AC' || data.verdict === 'AC') {
        setHasSolved(true);
      }
    },
  });

  const handleLanguageChange = (newLang: string) => {
    setLanguage(newLang);
    setCode(LANGUAGE_TEMPLATES[newLang as keyof typeof LANGUAGE_TEMPLATES]);
  };

  const handleTest = () => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    testMutation.mutate();
  };

  const handleRun = () => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    runMutation.mutate();
  };

  const handleSubmit = () => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    submitMutation.mutate();
  };

  if (isLoading) {
    return (
      <div className="text-center py-12">
        <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-blue-600 border-r-transparent"></div>
        <p className="mt-4 text-slate-600">Loading problem...</p>
      </div>
    );
  }

  if (!problem) {
    return (
      <div className="text-center py-12">
        <p className="text-red-600">Problem not found</p>
      </div>
    );
  }

  return (
    <div className="grid lg:grid-cols-2 gap-6 h-[calc(100vh-8rem)]">
      {/* Left Panel - Problem Description */}
      <div className="bg-white rounded-lg shadow-sm border p-6 overflow-y-auto">
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <h1 className="text-2xl font-bold">{problem.title}</h1>
            <button
              onClick={() => toggleBookmark(problemId)}
              className={cn(
                'p-2 rounded-lg transition-colors',
                isBookmarked(problemId)
                  ? 'bg-yellow-100 text-yellow-600 hover:bg-yellow-200'
                  : 'bg-slate-100 text-slate-400 hover:bg-slate-200'
              )}
              title={isBookmarked(problemId) ? 'Remove bookmark' : 'Bookmark problem'}
            >
              <Bookmark className={cn('h-5 w-5', isBookmarked(problemId) && 'fill-current')} />
            </button>
          </div>
          <div className="flex items-center gap-4 flex-wrap">
            <span
              className={cn('font-medium', getDifficultyColor(problem.difficulty))}
            >
              {problem.difficulty}
            </span>
            {problem.acceptance_rate && (
              <span className="text-slate-600">
                Acceptance: {problem.acceptance_rate.toFixed(1)}%
              </span>
            )}
            <div className="flex items-center gap-1 text-slate-600">
              <Clock className="h-4 w-4" />
              <span className="font-mono text-sm">{formatElapsedTime(elapsedTime)}</span>
            </div>
          </div>
        </div>

        {/* Description */}
        <div className="prose max-w-none mb-6">
          <div
            dangerouslySetInnerHTML={{ __html: problem.description }}
            className="text-slate-700"
          />
        </div>

        {/* Examples */}
        {problem.examples && problem.examples.length > 0 && (
          <div className="mb-6">
            <h3 className="font-semibold text-lg mb-3">Examples</h3>
            {problem.examples.map((example: any, index: number) => (
              <div
                key={index}
                className="bg-slate-50 rounded-lg p-4 mb-3 font-mono text-sm"
              >
                <div className="mb-2">
                  <span className="font-semibold">Input:</span> {example.input}
                </div>
                <div className="mb-2">
                  <span className="font-semibold">Output:</span> {example.output}
                </div>
                {example.explanation && (
                  <div className="text-slate-600">
                    <span className="font-semibold">Explanation:</span> {example.explanation}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Constraints */}
        {problem.constraints && (
          <div className="bg-blue-50 rounded-lg p-4">
            <h3 className="font-semibold mb-2">Constraints</h3>
            <ul className="text-sm text-slate-700 space-y-1">
              {Object.entries(problem.constraints).map(([key, value]: any) => (
                <li key={key} className="font-mono">
                  {value.min !== undefined && value.max !== undefined
                    ? `${value.min} ≤ ${key} ≤ ${value.max}`
                    : JSON.stringify(value)}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Tags */}
        {problem.tags && problem.tags.length > 0 && (
          <div className="mt-6">
            <h3 className="font-semibold mb-2">Tags</h3>
            <div className="flex flex-wrap gap-2">
              {problem.tags.map((tag: string) => (
                <span
                  key={tag}
                  className="px-3 py-1 bg-slate-100 text-slate-700 rounded-full text-sm"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Hints Section */}
        <div className="mt-6 bg-white rounded-lg shadow-sm border">
          <button
            onClick={() => setShowHints(!showHints)}
            className="w-full px-4 py-3 flex items-center justify-between hover:bg-slate-50 transition-colors"
          >
            <div className="flex items-center gap-2">
              <span className="text-lg">💡</span>
              <h3 className="font-semibold">Hints</h3>
            </div>
            <span className="text-slate-400">{showHints ? '−' : '+'}</span>
          </button>
          
          {showHints && (
            <div className="px-4 pb-4 space-y-3">
              {problem.hints && problem.hints.length > 0 ? (
                problem.hints.map((hint: string, index: number) => (
                  <div key={index}>
                    {index < revealedHints ? (
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                        <div className="text-sm font-semibold text-blue-900 mb-1">
                          Hint {index + 1}
                        </div>
                        <div className="text-sm text-blue-800">{hint}</div>
                      </div>
                    ) : index === revealedHints ? (
                      <button
                        onClick={() => setRevealedHints(revealedHints + 1)}
                        className="w-full text-left bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg p-3 transition-colors"
                      >
                        <div className="text-sm font-semibold text-slate-700">
                          🔒 Click to reveal Hint {index + 1}
                        </div>
                      </button>
                    ) : null}
                  </div>
                ))
              ) : (
                <div className="text-sm text-slate-600 italic px-4 py-2">
                  No hints available for this problem yet.
                </div>
              )}
            </div>
          )}
        </div>

        {/* Solution Section - Only shown after solving */}
        {hasSolved && (
          <div className="mt-6 bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg shadow-sm border border-green-200">
            <button
              onClick={() => setShowSolution(!showSolution)}
              className="w-full px-4 py-3 flex items-center justify-between hover:bg-green-100/50 transition-colors rounded-lg"
            >
              <div className="flex items-center gap-2">
                <span className="text-lg">✅</span>
                <h3 className="font-semibold text-green-900">Editorial Solution</h3>
                <span className="text-xs bg-green-200 text-green-800 px-2 py-1 rounded-full">
                  Unlocked
                </span>
              </div>
              <span className="text-green-600">{showSolution ? '−' : '+'}</span>
            </button>
            
            {showSolution && problem.solution && (
              <div className="px-4 pb-4 space-y-4">
                <div className="bg-white rounded-lg p-4 border border-green-200">
                  {problem.solution.approach && (
                    <>
                      <h4 className="font-semibold text-green-900 mb-2">Approach</h4>
                      <p className="text-sm text-slate-700 mb-3 whitespace-pre-line">
                        {problem.solution.approach}
                      </p>
                    </>
                  )}
                  
                  {problem.solution.complexity && (problem.solution.complexity.time || problem.solution.complexity.space) && (
                    <>
                      <h4 className="font-semibold text-green-900 mb-2">Complexity Analysis</h4>
                      <ul className="text-sm text-slate-700 space-y-1 mb-3">
                        {problem.solution.complexity.time && <li>• Time: {problem.solution.complexity.time}</li>}
                        {problem.solution.complexity.space && <li>• Space: {problem.solution.complexity.space}</li>}
                      </ul>
                    </>
                  )}

                  {problem.solution.code && (
                    <>
                      {problem.solution.code.python && (
                        <>
                          <h4 className="font-semibold text-green-900 mb-2">Solution Code (Python)</h4>
                          <pre className="bg-slate-900 text-slate-100 p-4 rounded-lg overflow-x-auto text-sm mb-4">
                            <code>{problem.solution.code.python}</code>
                          </pre>
                        </>
                      )}
                      
                      {problem.solution.code.java && (
                        <>
                          <h4 className="font-semibold text-green-900 mb-2">Solution Code (Java)</h4>
                          <pre className="bg-slate-900 text-slate-100 p-4 rounded-lg overflow-x-auto text-sm mb-4">
                            <code>{problem.solution.code.java}</code>
                          </pre>
                        </>
                      )}
                      
                      {problem.solution.code.cpp && (
                        <>
                          <h4 className="font-semibold text-green-900 mb-2">Solution Code (C++)</h4>
                          <pre className="bg-slate-900 text-slate-100 p-4 rounded-lg overflow-x-auto text-sm">
                            <code>{problem.solution.code.cpp}</code>
                          </pre>
                        </>
                      )}
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right Panel - Code Editor */}
      <div className="flex flex-col gap-4">
        {/* Language Selector + Actions */}
        <div className="bg-white rounded-lg shadow-sm border p-4 flex items-center justify-between">
          <div className="flex gap-2">
            {['python', 'java', 'cpp'].map((lang) => (
              <button
                key={lang}
                onClick={() => handleLanguageChange(lang)}
                className={cn(
                  'px-4 py-2 rounded-lg font-medium transition-colors',
                  language === lang
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                )}
              >
                {lang === 'cpp' ? 'C++' : lang.charAt(0).toUpperCase() + lang.slice(1)}
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            <button
              onClick={handleRun}
              disabled={runMutation.isPending}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium disabled:opacity-50 transition-colors"
            >
              {runMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Play className="h-4 w-4" />
              )}
              Run Code
            </button>
            <button
              onClick={handleSubmit}
              disabled={submitMutation.isPending}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium disabled:opacity-50 transition-colors"
            >
              {submitMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              Submit
            </button>
          </div>
        </div>

        {/* Code Editor */}
        <div className="flex-1">
          <CodeEditor
            value={code}
            onChange={(value) => setCode(value)}
            language={language as 'python' | 'java' | 'cpp' | 'javascript'}
            height="500px"
          />
        </div>

        {/* Test Cases Display */}
        {problem.test_cases?.visible && problem.test_cases.visible.length > 0 && (
          <div className="bg-white rounded-lg shadow-sm border overflow-hidden p-6">
            <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
              <span className="text-blue-600">📝</span>
              Test Cases
              <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full">
                {problem.test_cases.visible.length} visible
              </span>
            </h3>
            <TestCasesTabs
              visibleTests={problem.test_cases.visible}
              testResults={runResult?.results}
              isRunning={runMutation.isPending}
            />
          </div>
        )}

        {/* Run Code Results */}
        {runResult && runResult.success && (
          <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
            <div className={`border-b px-4 py-3 ${runResult.summary?.all_passed ? 'bg-green-50' : 'bg-orange-50'}`}>
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-lg">Run Results</h3>
                <div className="flex items-center gap-3">
                  <span className="text-sm text-slate-600">
                    {runResult.summary?.passed} / {runResult.summary?.total} passed
                  </span>
                  {runResult.summary?.all_passed ? (
                    <CheckCircle2 className="h-6 w-6 text-green-600" />
                  ) : (
                    <XCircle className="h-6 w-6 text-orange-600" />
                  )}
                </div>
              </div>
            </div>
            
            <div className="p-4">
              <div className={`rounded-lg p-4 ${runResult.summary?.all_passed ? 'bg-green-50 border border-green-200' : 'bg-orange-50 border border-orange-200'}`}>
                <p className={`font-medium ${runResult.summary?.all_passed ? 'text-green-900' : 'text-orange-900'}`}>
                  {runResult.summary?.all_passed 
                    ? '✅ All visible test cases passed! Click Submit to test against hidden cases.' 
                    : '❌ Some test cases failed. Review the results above and fix your code.'}
                </p>
              </div>
              
              {runResult.execution && (
                <div className="mt-4 flex gap-4 text-sm text-slate-600">
                  <span>
                    Total Runtime: <span className="font-mono font-semibold">{runResult.execution.total_time_ms}ms</span>
                  </span>
                  {runResult.execution.memory_kb > 0 && (
                    <span>
                      Memory: <span className="font-mono font-semibold">{(runResult.execution.memory_kb / 1024).toFixed(2)}MB</span>
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Test Results */}
        {testResult && (
          <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
            <div className="bg-slate-50 border-b px-4 py-3">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-lg">Test Results</h3>
                <span className={cn('text-2xl font-bold', getVerdictColor(testResult.verdict))}>
                  {testResult.verdict_name}
                </span>
              </div>
            </div>
            
            <div className="p-4">
              <div className="flex items-center justify-between mb-4 pb-4 border-b">
                <div>
                  <div className="text-sm text-slate-600 mb-1">Tests Passed</div>
                  <div className="text-2xl font-bold">
                    {testResult.passed_tests} / {testResult.total_tests}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm text-slate-600 mb-1">Success Rate</div>
                  <div className="text-2xl font-bold text-blue-600">
                    {Math.round((testResult.passed_tests / testResult.total_tests) * 100)}%
                  </div>
                </div>
              </div>
              
              <div className={cn(
                'rounded-lg p-4 mb-4',
                testResult.verdict === 'AC' ? 'bg-green-50 border border-green-200' :
                'bg-orange-50 border border-orange-200'
              )}>
                <p className={cn(
                  'font-medium',
                  testResult.verdict === 'AC' ? 'text-green-900' : 'text-orange-900'
                )}>
                  {testResult.verdict_message}
                </p>
              </div>
              
              {testResult.test_results && testResult.test_results.length > 0 && (
                <div className="space-y-2">
                  <div className="text-sm font-semibold text-slate-700 mb-2">
                    Individual Test Cases
                  </div>
                  {testResult.test_results.map((result: any, idx: number) => (
                    <div
                      key={idx}
                      className={cn(
                        'rounded-lg p-4 border',
                        result.verdict === 'AC' 
                          ? 'bg-green-50 border-green-200' 
                          : 'bg-red-50 border-red-200'
                      )}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          {result.verdict === 'AC' ? (
                            <CheckCircle2 className="h-5 w-5 text-green-600" />
                          ) : (
                            <XCircle className="h-5 w-5 text-red-600" />
                          )}
                          <span className={cn(
                            'font-semibold',
                            result.verdict === 'AC' ? 'text-green-900' : 'text-red-900'
                          )}>
                            Test Case {result.test_case_id}
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className={cn(
                            'font-mono text-sm',
                            result.verdict === 'AC' ? 'text-green-700' : 'text-red-700'
                          )}>
                            {result.verdict_name}
                          </span>
                          <span className="text-slate-600 text-sm">
                            {formatTime(result.execution_time_ms)}
                          </span>
                        </div>
                      </div>
                      {result.verdict !== 'AC' && result.error_detail && (
                        <div className="bg-red-100 rounded p-3 mt-2">
                          <div className="text-xs font-semibold text-red-900 mb-1">Error:</div>
                          <div className="text-sm text-red-800 font-mono">
                            {result.error_detail}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Submission Results */}
        {submissionResult && submissionResult.success && (
          <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
            <div className={cn(
              'border-b px-4 py-3',
              submissionResult.stats?.accepted ? 'bg-green-50' : 'bg-red-50'
            )}>
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-lg">Final Submission</h3>
                <span className={cn('text-2xl font-bold', 
                  submissionResult.stats?.accepted ? 'text-green-600' : 'text-red-600'
                )}>
                  {submissionResult.verdict?.name || submissionResult.verdict?.code}
                </span>
              </div>
            </div>
            
            <div className="p-6 space-y-6">
              {/* Stats Grid */}
              <div className="grid md:grid-cols-3 gap-4">
                <div className="text-center p-4 bg-slate-50 rounded-lg">
                  <div className="text-sm text-slate-600 mb-2">Tests Passed</div>
                  <div className="text-3xl font-bold text-blue-600">
                    {submissionResult.stats?.passed_tests}/{submissionResult.stats?.total_tests}
                  </div>
                </div>
                <div className="text-center p-4 bg-slate-50 rounded-lg">
                  <div className="text-sm text-slate-600 mb-2">Accuracy</div>
                  <div className="text-3xl font-bold text-purple-600">
                    {Math.round((submissionResult.stats?.passed_tests / submissionResult.stats?.total_tests) * 100)}%
                  </div>
                </div>
                <div className="text-center p-4 bg-slate-50 rounded-lg">
                  <div className="text-sm text-slate-600 mb-2">Runtime</div>
                  <div className="text-3xl font-bold text-green-600">
                    {submissionResult.stats?.execution_time_ms 
                      ? formatTime(submissionResult.stats.execution_time_ms) 
                      : 'N/A'}
                  </div>
                </div>
              </div>

              {/* Visible Test Results */}
              {submissionResult.results?.visible_tests && submissionResult.results.visible_tests.length > 0 && (
                <div>
                  <h4 className="font-semibold text-slate-700 mb-3">Visible Test Cases</h4>
                  <div className="space-y-2">
                    {submissionResult.results.visible_tests.map((test: any, idx: number) => (
                      <div
                        key={idx}
                        className={cn(
                          'rounded-lg p-3 border',
                          test.passed 
                            ? 'bg-green-50 border-green-200' 
                            : 'bg-red-50 border-red-200'
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            {test.passed ? (
                              <CheckCircle2 className="h-4 w-4 text-green-600" />
                            ) : (
                              <XCircle className="h-4 w-4 text-red-600" />
                            )}
                            <span className="font-medium text-sm">Test {test.test_number}</span>
                          </div>
                          <span className="text-xs text-slate-600">{test.time_ms}ms</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Hidden Tests Summary (LeetCode style) */}
              {submissionResult.results?.hidden_tests_summary && (
                <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-semibold text-slate-700 mb-1">Hidden Test Cases</h4>
                      <p className="text-sm text-slate-600">
                        {submissionResult.results.hidden_tests_summary.passed} / {submissionResult.results.hidden_tests_summary.total} passed
                      </p>
                    </div>
                    <div className="text-right">
                      {submissionResult.results.hidden_tests_summary.passed === submissionResult.results.hidden_tests_summary.total ? (
                        <CheckCircle2 className="h-8 w-8 text-green-600" />
                      ) : (
                        <XCircle className="h-8 w-8 text-red-600" />
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 mt-2">
                    Hidden test cases validate edge cases and performance
                  </p>
                </div>
              )}

              {/* Final Verdict */}
              <div className={cn(
                'rounded-lg p-6 text-center',
                submissionResult.stats?.accepted 
                  ? 'bg-green-50 border-2 border-green-200' 
                  : 'bg-red-50 border-2 border-red-200'
              )}>
                <p className={cn(
                  'text-xl font-semibold',
                  submissionResult.stats?.accepted ? 'text-green-900' : 'text-red-900'
                )}>
                  {submissionResult.verdict?.message || 
                   (submissionResult.stats?.accepted ? '🎉 Accepted! All tests passed.' : '❌ Wrong Answer')}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
