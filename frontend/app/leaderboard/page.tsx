'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import { Trophy, Medal, Award, TrendingUp, User } from 'lucide-react';
import { cn } from '@/lib/utils';
import Link from 'next/link';

export default function LeaderboardPage() {
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState<'problems_solved' | 'acceptance_rate'>('problems_solved');
  
  const { data, isLoading, error } = useQuery({
    queryKey: ['leaderboard', page, sortBy],
    queryFn: async () => {
      const response = await axios.get('http://localhost:3001/api/users/leaderboard', {
        params: {
          page,
          limit: 50,
          sort_by: sortBy,
        },
      });
      return response.data;
    },
  });

  const getRankIcon = (rank: number) => {
    if (rank === 1) return <Trophy className="h-6 w-6 text-yellow-500" />;
    if (rank === 2) return <Medal className="h-6 w-6 text-slate-400" />;
    if (rank === 3) return <Award className="h-6 w-6 text-orange-600" />;
    return null;
  };

  const getRankColor = (rank: number) => {
    if (rank === 1) return 'bg-yellow-50 border-yellow-200';
    if (rank === 2) return 'bg-slate-50 border-slate-200';
    if (rank === 3) return 'bg-orange-50 border-orange-200';
    return 'bg-white';
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-8 text-center">
        <div className="flex justify-center mb-4">
          <Trophy className="h-16 w-16 text-yellow-500" />
        </div>
        <h1 className="text-4xl font-bold mb-2">Leaderboard</h1>
        <p className="text-slate-600">Top performers in the coding community</p>
      </div>

      {/* Sort Options */}
      <div className="bg-white rounded-lg shadow-sm border p-4 mb-6">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-slate-700">Sort by:</span>
          <div className="flex gap-2">
            <button
              onClick={() => {
                setSortBy('problems_solved');
                setPage(1);
              }}
              className={cn(
                'px-4 py-2 rounded-lg font-medium transition-colors',
                sortBy === 'problems_solved'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              )}
            >
              Problems Solved
            </button>
            <button
              onClick={() => {
                setSortBy('acceptance_rate');
                setPage(1);
              }}
              className={cn(
                'px-4 py-2 rounded-lg font-medium transition-colors',
                sortBy === 'acceptance_rate'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              )}
            >
              Acceptance Rate
            </button>
          </div>
        </div>
      </div>

      {/* Leaderboard Table */}
      {isLoading ? (
        <div className="bg-white rounded-lg shadow-sm border p-12 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Loading leaderboard...</p>
        </div>
      ) : error ? (
        <div className="bg-red-50 border border-red-200 rounded-lg p-8 text-center">
          <p className="text-red-600">Failed to load leaderboard. Please try again.</p>
        </div>
      ) : data?.users && data.users.length > 0 ? (
        <>
          <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
            <table className="w-full">
              <thead className="border-b bg-slate-50">
                <tr>
                  <th className="text-left py-4 px-6 font-semibold text-slate-700">Rank</th>
                  <th className="text-left py-4 px-6 font-semibold text-slate-700">User</th>
                  <th className="text-left py-4 px-6 font-semibold text-slate-700">Problems Solved</th>
                  <th className="text-left py-4 px-6 font-semibold text-slate-700">Easy / Medium / Hard</th>
                  <th className="text-left py-4 px-6 font-semibold text-slate-700">Acceptance Rate</th>
                  <th className="text-left py-4 px-6 font-semibold text-slate-700">Streak</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {data.users.map((user: any, index: number) => {
                  const rank = (page - 1) * 50 + index + 1;
                  return (
                    <tr
                      key={user.user_id}
                      className={cn(
                        'hover:bg-slate-50 transition-colors',
                        getRankColor(rank),
                        rank <= 3 && 'border-l-4'
                      )}
                    >
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-2">
                          {getRankIcon(rank)}
                          <span className={cn(
                            'font-bold text-lg',
                            rank === 1 && 'text-yellow-600',
                            rank === 2 && 'text-slate-600',
                            rank === 3 && 'text-orange-600'
                          )}>
                            #{rank}
                          </span>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-2">
                          <User className="h-5 w-5 text-slate-400" />
                          <Link
                            href={`/users/${user.user_id}`}
                            className="font-medium text-blue-600 hover:text-blue-700 hover:underline"
                          >
                            {user.username}
                          </Link>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <span className="font-bold text-2xl text-blue-600">
                          {user.total_solved || 0}
                        </span>
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex gap-2 text-sm">
                          <span className="text-green-600 font-semibold">
                            {user.easy_solved || 0}
                          </span>
                          <span className="text-slate-400">/</span>
                          <span className="text-yellow-600 font-semibold">
                            {user.medium_solved || 0}
                          </span>
                          <span className="text-slate-400">/</span>
                          <span className="text-red-600 font-semibold">
                            {user.hard_solved || 0}
                          </span>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-2">
                          <TrendingUp className="h-4 w-4 text-green-600" />
                          <span className="font-semibold">
                            {user.acceptance_rate ? `${user.acceptance_rate.toFixed(1)}%` : '0%'}
                          </span>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <span className="font-semibold text-orange-600">
                          {user.current_streak || 0} days
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {data.pagination && (
            <div className="flex items-center justify-between mt-6">
              <div className="text-sm text-slate-600">
                Showing {(page - 1) * 50 + 1}-{Math.min(page * 50, data.pagination.total)} of {data.pagination.total} users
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
      ) : (
        <div className="bg-white rounded-lg shadow-sm border p-12 text-center">
          <Trophy className="h-16 w-16 text-slate-300 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-slate-700 mb-2">No users yet</h3>
          <p className="text-slate-600">Be the first to start solving problems!</p>
        </div>
      )}
    </div>
  );
}
