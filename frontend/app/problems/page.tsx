'use client';

import { useQuery } from '@tanstack/react-query';
import { getProblems } from '@/lib/api';
import { useState } from 'react';
import Link from 'next/link';
import { Search, Filter, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn, getDifficultyColor } from '@/lib/utils';
import { ProblemTableSkeleton } from '@/components/skeletons';

export default function ProblemsPage() {
  const [page, setPage] = useState(1);
  const [difficulty, setDifficulty] = useState('');
  const [search, setSearch] = useState('');

  const { data, isLoading, error } = useQuery({
    queryKey: ['problems', page, difficulty, search],
    queryFn: () =>
      getProblems({
        page,
        limit: 20,
        difficulty: difficulty || undefined,
        search: search || undefined,
      }),
  });

  return (
    <div className="max-w-7xl mx-auto">
      <h1 className="text-4xl font-bold mb-8">Problems</h1>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-sm border p-6 mb-6">
        <div className="flex flex-wrap gap-4">
          {/* Search */}
          <div className="flex-1 min-w-[300px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-slate-400" />
              <input
                type="text"
                placeholder="Search problems..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Difficulty Filter */}
          <div className="flex gap-2">
            <button
              onClick={() => {
                setDifficulty('');
                setPage(1);
              }}
              className={cn(
                'px-4 py-2 rounded-lg font-medium transition-colors',
                difficulty === ''
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              )}
            >
              All
            </button>
            <button
              onClick={() => {
                setDifficulty('easy');
                setPage(1);
              }}
              className={cn(
                'px-4 py-2 rounded-lg font-medium transition-colors',
                difficulty === 'easy'
                  ? 'bg-green-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              )}
            >
              Easy
            </button>
            <button
              onClick={() => {
                setDifficulty('medium');
                setPage(1);
              }}
              className={cn(
                'px-4 py-2 rounded-lg font-medium transition-colors',
                difficulty === 'medium'
                  ? 'bg-yellow-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              )}
            >
              Medium
            </button>
            <button
              onClick={() => {
                setDifficulty('hard');
                setPage(1);
              }}
              className={cn(
                'px-4 py-2 rounded-lg font-medium transition-colors',
                difficulty === 'hard'
                  ? 'bg-red-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              )}
            >
              Hard
            </button>
          </div>
        </div>
      </div>

      {/* Loading State */}
      {isLoading && <ProblemTableSkeleton />}

      {/* Error State */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
          <p className="text-red-600">Failed to load problems. Please try again.</p>
        </div>
      )}

      {/* Problems Table */}
      {data && (
        <>
          <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
            <table className="w-full">
              <thead className="bg-slate-50 border-b">
                <tr>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">
                    Title
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">
                    Difficulty
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">
                    Acceptance
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">
                    Tags
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {data.problems.map((problem: any) => (
                  <tr
                    key={problem.problem_id}
                    className="hover:bg-slate-50 transition-colors"
                  >
                    <td className="px-6 py-4">
                      <Link
                        href={`/problems/${problem.problem_id}`}
                        className="text-blue-600 hover:text-blue-700 font-medium"
                      >
                        {problem.title}
                      </Link>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={cn(
                          'font-medium',
                          getDifficultyColor(problem.difficulty)
                        )}
                      >
                        {problem.difficulty}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {problem.acceptance_rate
                        ? `${problem.acceptance_rate.toFixed(1)}%`
                        : 'N/A'}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-2">
                        {problem.tags?.slice(0, 3).map((tag: string) => (
                          <span
                            key={tag}
                            className="px-2 py-1 bg-slate-100 text-slate-700 text-xs rounded"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="mt-6 flex items-center justify-between">
            <p className="text-slate-600">
              Page {data.pagination.page} of {data.pagination.pages} ({data.pagination.total} problems)
            </p>
            
            <div className="flex gap-2">
              <button
                onClick={() => setPage(page - 1)}
                disabled={page === 1}
                className="px-4 py-2 border rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50 flex items-center gap-2"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </button>
              <button
                onClick={() => setPage(page + 1)}
                disabled={page >= data.pagination.pages}
                className="px-4 py-2 border rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50 flex items-center gap-2"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
