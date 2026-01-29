'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getUserSubmissions } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Clock, Code, FileText, Filter } from 'lucide-react';
import { cn, getVerdictColor, formatTime } from '@/lib/utils';
import { SubmissionTableSkeleton } from '@/components/skeletons';

export default function SubmissionsPage() {
  const { user, isAuthenticated } = useAuthStore();
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [verdictFilter, setVerdictFilter] = useState<string>('all');
  
  if (!isAuthenticated || !user) {
    router.push('/login');
    return null;
  }

  const { data, isLoading, error } = useQuery({
    queryKey: ['submissions', user.user_id, page, verdictFilter],
    queryFn: () => getUserSubmissions(user.user_id, {
      page,
      limit: 20,
      ...(verdictFilter !== 'all' && { verdict: verdictFilter })
    }),
    enabled: !!user.user_id,
  });

  const verdicts = ['all', 'AC', 'WA', 'TLE', 'MLE', 'RE', 'CE'];

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-2">My Submissions</h1>
        <p className="text-slate-600">View your submission history and track your progress</p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-sm border p-4 mb-6">
        <div className="flex items-center gap-2 mb-3">
          <Filter className="h-5 w-5 text-slate-600" />
          <span className="font-semibold text-slate-700">Filter by Verdict</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {verdicts.map((verdict) => (
            <button
              key={verdict}
              onClick={() => {
                setVerdictFilter(verdict);
                setPage(1);
              }}
              className={cn(
                'px-4 py-2 rounded-lg font-medium transition-colors',
                verdictFilter === verdict
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              )}
            >
              {verdict === 'all' ? 'All' : verdict}
            </button>
          ))}
        </div>
      </div>

      {/* Submissions Table */}
      {isLoading ? (
        <SubmissionTableSkeleton />
      ) : error ? (
        <div className="bg-white rounded-lg shadow-sm border p-8 text-center text-red-600">
          Failed to load submissions
        </div>
      ) : data?.submissions && data.submissions.length > 0 ? (
        <div className="bg-white rounded-lg shadow-sm border">
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b bg-slate-50">
                  <tr>
                    <th className="text-left py-4 px-6 font-semibold text-slate-700">Time</th>
                    <th className="text-left py-4 px-6 font-semibold text-slate-700">Problem</th>
                    <th className="text-left py-4 px-6 font-semibold text-slate-700">Language</th>
                    <th className="text-left py-4 px-6 font-semibold text-slate-700">Verdict</th>
                    <th className="text-left py-4 px-6 font-semibold text-slate-700">Runtime</th>
                    <th className="text-left py-4 px-6 font-semibold text-slate-700">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {data.submissions.map((submission: any) => (
                    <tr key={submission.submission_id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-4 px-6 text-slate-600 text-sm">
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4" />
                          {new Date(submission.submitted_at).toLocaleString()}
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <Link
                          href={`/problems/${submission.problem_id}`}
                          className="text-blue-600 hover:text-blue-700 font-medium hover:underline"
                        >
                          {submission.problem_id}
                        </Link>
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-2 text-slate-600">
                          <Code className="h-4 w-4" />
                          <span className="capitalize">{submission.language}</span>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <span className={cn('font-bold text-lg', getVerdictColor(submission.verdict))}>
                          {submission.verdict}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-slate-600">
                        {submission.execution_time ? formatTime(submission.execution_time) : 'N/A'}
                      </td>
                      <td className="py-4 px-6">
                        <Link
                          href={`/submissions/${submission.submission_id}`}
                          className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-700 font-medium"
                        >
                          <FileText className="h-4 w-4" />
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {data.pagination && (
              <div className="flex items-center justify-between px-6 py-4 border-t bg-slate-50">
                <div className="text-sm text-slate-600">
                  Showing page {data.pagination.page} of {data.pagination.pages} 
                  ({data.pagination.total} total submissions)
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="px-4 py-2 border rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-white transition-colors"
                  >
                    Previous
                  </button>
                  <button
                    onClick={() => setPage(p => p + 1)}
                    disabled={!data.pagination.pages || page >= data.pagination.pages}
                    className="px-4 py-2 border rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-white transition-colors"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-sm border text-center py-12">
          <Code className="h-16 w-16 text-slate-300 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-slate-700 mb-2">No submissions yet</h3>
          <p className="text-slate-600 mb-4">
            Start solving problems to see your submission history here
          </p>
          <Link
            href="/problems"
            className="inline-block bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors"
          >
            Browse Problems
          </Link>
        </div>
      )}
    </div>
  );
}
