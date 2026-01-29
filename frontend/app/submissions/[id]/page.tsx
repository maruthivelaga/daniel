'use client';

import { useQuery } from '@tanstack/react-query';
import { getSubmission } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Clock, Code, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import { cn, getVerdictColor, formatTime } from '@/lib/utils';

export default function SubmissionDetailPage({ params }: { params: { id: string } }) {
  const { user, isAuthenticated } = useAuthStore();
  const router = useRouter();

  if (!isAuthenticated || !user) {
    router.push('/login');
    return null;
  }

  const { data: submission, isLoading, error } = useQuery({
    queryKey: ['submission', params.id],
    queryFn: () => getSubmission(params.id),
  });

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  if (error || !submission) {
    return (
      <div className="max-w-6xl mx-auto">
        <div className="bg-red-50 border border-red-200 rounded-lg p-8 text-center">
          <XCircle className="h-12 w-12 text-red-600 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-red-900 mb-2">Submission Not Found</h2>
          <p className="text-red-700 mb-4">
            This submission doesn't exist or you don't have permission to view it
          </p>
          <Link href="/submissions" className="text-blue-600 hover:text-blue-700 font-medium">
            ← Back to Submissions
          </Link>
        </div>
      </div>
    );
  }

  const getVerdictIcon = (verdict: string) => {
    if (verdict === 'AC') return <CheckCircle className="h-8 w-8 text-green-600" />;
    if (verdict === 'WA' || verdict === 'TLE' || verdict === 'MLE') 
      return <XCircle className="h-8 w-8 text-red-600" />;
    return <AlertCircle className="h-8 w-8 text-orange-600" />;
  };

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <Link
          href="/submissions"
          className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-700 font-medium mb-4"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Submissions
        </Link>
        <h1 className="text-4xl font-bold mb-2">Submission Details</h1>
        <p className="text-slate-600">
          Submitted on {new Date(submission.submitted_at).toLocaleString()}
        </p>
      </div>

      {/* Verdict Card */}
      <div className="bg-white rounded-lg shadow-sm border p-8 mb-6">
        <div className="flex items-center gap-4 mb-6">
          {getVerdictIcon(submission.verdict)}
          <div>
            <h2 className={cn('text-3xl font-bold', getVerdictColor(submission.verdict))}>
              {submission.verdict}
            </h2>
            <p className="text-slate-600 mt-1">
              {submission.verdict === 'AC' ? 'All test cases passed!' : 
               submission.verdict === 'WA' ? 'Wrong answer on some test cases' :
               submission.verdict === 'TLE' ? 'Time limit exceeded' :
               submission.verdict === 'MLE' ? 'Memory limit exceeded' :
               submission.verdict === 'RE' ? 'Runtime error occurred' :
               'Compilation error'}
            </p>
          </div>
        </div>

        {/* Stats */}
        <div className="grid md:grid-cols-4 gap-6 bg-slate-50 rounded-lg p-6">
          <div>
            <div className="text-sm text-slate-600 mb-1">Problem</div>
            <Link
              href={`/problems/${submission.problem_id}`}
              className="font-semibold text-blue-600 hover:text-blue-700"
            >
              {submission.problem_id}
            </Link>
          </div>
          <div>
            <div className="text-sm text-slate-600 mb-1">Language</div>
            <div className="font-semibold capitalize">{submission.language}</div>
          </div>
          <div>
            <div className="text-sm text-slate-600 mb-1">Execution Time</div>
            <div className="font-semibold">
              {submission.execution_time ? formatTime(submission.execution_time) : 'N/A'}
            </div>
          </div>
          <div>
            <div className="text-sm text-slate-600 mb-1">Tests Passed</div>
            <div className="font-semibold">
              {submission.tests_passed || 0} / {submission.total_tests || 0}
            </div>
          </div>
        </div>
      </div>

      {/* Code */}
      <div className="bg-white rounded-lg shadow-sm border mb-6">
        <div className="border-b px-6 py-4 bg-slate-50">
          <div className="flex items-center gap-2">
            <Code className="h-5 w-5 text-slate-600" />
            <h3 className="text-lg font-semibold">Submitted Code</h3>
          </div>
        </div>
        <div className="p-6">
          <pre className="bg-slate-900 text-slate-100 p-6 rounded-lg overflow-x-auto">
            <code>{submission.code}</code>
          </pre>
        </div>
      </div>

      {/* Test Results */}
      {submission.test_results && submission.test_results.length > 0 && (
        <div className="bg-white rounded-lg shadow-sm border">
          <div className="border-b px-6 py-4 bg-slate-50">
            <h3 className="text-lg font-semibold">Test Results</h3>
          </div>
          <div className="divide-y">
            {submission.test_results.map((result: any, index: number) => (
              <div key={index} className="p-6 hover:bg-slate-50 transition-colors">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    {result.passed ? (
                      <CheckCircle className="h-5 w-5 text-green-600 flex-shrink-0" />
                    ) : (
                      <XCircle className="h-5 w-5 text-red-600 flex-shrink-0" />
                    )}
                    <div>
                      <div className="font-semibold">
                        Test Case {index + 1}
                        {result.category && (
                          <span className="ml-2 text-sm font-normal text-slate-600">
                            ({result.category})
                          </span>
                        )}
                      </div>
                      {result.execution_time && (
                        <div className="text-sm text-slate-600 flex items-center gap-1 mt-1">
                          <Clock className="h-3 w-3" />
                          {formatTime(result.execution_time)}
                        </div>
                      )}
                    </div>
                  </div>
                  <span className={cn(
                    'font-semibold',
                    result.passed ? 'text-green-600' : 'text-red-600'
                  )}>
                    {result.passed ? 'PASSED' : 'FAILED'}
                  </span>
                </div>

                {!result.passed && result.error && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-4 mt-3">
                    <div className="text-sm font-semibold text-red-900 mb-1">Error:</div>
                    <div className="text-sm text-red-700 font-mono">{result.error}</div>
                  </div>
                )}

                {result.input !== undefined && (
                  <div className="mt-3 grid md:grid-cols-2 gap-4">
                    <div>
                      <div className="text-sm font-semibold text-slate-700 mb-1">Input:</div>
                      <div className="bg-slate-100 rounded px-3 py-2 text-sm font-mono">
                        {JSON.stringify(result.input)}
                      </div>
                    </div>
                    {result.output !== undefined && (
                      <div>
                        <div className="text-sm font-semibold text-slate-700 mb-1">
                          {result.passed ? 'Output:' : 'Your Output:'}
                        </div>
                        <div className={cn(
                          'rounded px-3 py-2 text-sm font-mono',
                          result.passed ? 'bg-green-50' : 'bg-red-50'
                        )}>
                          {JSON.stringify(result.output)}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
