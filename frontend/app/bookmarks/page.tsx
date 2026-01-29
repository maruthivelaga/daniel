'use client';

import { useQuery } from '@tanstack/react-query';
import { getProblems } from '@/lib/api';
import { useBookmarksStore } from '@/store/bookmarksStore';
import Link from 'next/link';
import { Bookmark, X } from 'lucide-react';
import { cn, getDifficultyColor } from '@/lib/utils';

export default function BookmarksPage() {
  const { bookmarks, removeBookmark } = useBookmarksStore();
  const bookmarksArray = Array.from(bookmarks);

  const { data, isLoading } = useQuery({
    queryKey: ['bookmarked-problems', bookmarksArray],
    queryFn: () => getProblems({}),
    enabled: bookmarksArray.length > 0,
  });

  // Filter to only show bookmarked problems
  const bookmarkedProblems = data?.problems?.filter((p: any) => 
    bookmarksArray.includes(p.problem_id)
  ) || [];

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <Bookmark className="h-8 w-8 text-yellow-600 fill-current" />
          <h1 className="text-4xl font-bold">Bookmarked Problems</h1>
        </div>
        <p className="text-slate-600">
          Problems you've saved for later ({bookmarksArray.length})
        </p>
      </div>

      {isLoading ? (
        <div className="bg-white rounded-lg shadow-sm border p-12 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Loading bookmarks...</p>
        </div>
      ) : bookmarksArray.length === 0 ? (
        <div className="bg-white rounded-lg shadow-sm border p-12 text-center">
          <Bookmark className="h-16 w-16 text-slate-300 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-slate-700 mb-2">No bookmarks yet</h3>
          <p className="text-slate-600 mb-4">
            Bookmark problems to save them for later practice
          </p>
          <Link
            href="/problems"
            className="inline-block bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors"
          >
            Browse Problems
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
          <table className="w-full">
            <thead className="border-b bg-slate-50">
              <tr>
                <th className="text-left py-3 px-4 font-semibold">Title</th>
                <th className="text-left py-3 px-4 font-semibold">Difficulty</th>
                <th className="text-left py-3 px-4 font-semibold">Acceptance</th>
                <th className="text-left py-3 px-4 font-semibold">Tags</th>
                <th className="text-left py-3 px-4 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {bookmarkedProblems.map((problem: any) => (
                <tr key={problem.problem_id} className="hover:bg-slate-50">
                  <td className="py-3 px-4">
                    <Link
                      href={`/problems/${problem.problem_id}`}
                      className="text-blue-600 hover:text-blue-700 font-medium hover:underline"
                    >
                      {problem.title}
                    </Link>
                  </td>
                  <td className="py-3 px-4">
                    <span className={cn('font-semibold', getDifficultyColor(problem.difficulty))}>
                      {problem.difficulty}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-600">
                    {problem.acceptance_rate ? `${problem.acceptance_rate.toFixed(1)}%` : 'N/A'}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex gap-1 flex-wrap">
                      {problem.tags?.slice(0, 2).map((tag: string) => (
                        <span
                          key={tag}
                          className="px-2 py-1 bg-slate-100 text-slate-600 rounded text-xs"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <button
                      onClick={() => removeBookmark(problem.problem_id)}
                      className="p-1 hover:bg-red-100 rounded text-red-600 transition-colors"
                      title="Remove bookmark"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
