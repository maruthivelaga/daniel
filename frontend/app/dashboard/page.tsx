'use client';

import { useQuery } from '@tanstack/react-query';
import { getUserStats, getUserSubmissions } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Trophy, Calendar, TrendingUp, Code } from 'lucide-react';
import { cn, getDifficultyColor, getVerdictColor } from '@/lib/utils';

export default function DashboardPage() {
  const { user, isAuthenticated } = useAuthStore();
  const router = useRouter();

  if (!isAuthenticated || !user) {
    router.push('/login');
    return null;
  }

  const { data: stats } = useQuery({
    queryKey: ['user-stats', user.user_id],
    queryFn: () => getUserStats(user.user_id),
    enabled: !!user.user_id,
  });

  const { data: submissions } = useQuery({
    queryKey: ['user-submissions', user.user_id],
    queryFn: () => getUserSubmissions(user.user_id, { limit: 10 }),
    enabled: !!user.user_id,
  });

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-2">Dashboard</h1>
        <p className="text-slate-600">Welcome back, {user.username}!</p>
      </div>

      {/* Stats Cards */}
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-blue-100 w-12 h-12 rounded-lg flex items-center justify-center">
              <Trophy className="h-6 w-6 text-blue-600" />
            </div>
            <span className="text-3xl font-bold text-blue-600">
              {stats?.progress?.problems_solved || 0}
            </span>
          </div>
          <h3 className="text-lg font-semibold mb-1">Solved</h3>
          <p className="text-sm text-slate-600">Problems completed</p>
        </div>

        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-green-100 w-12 h-12 rounded-lg flex items-center justify-center">
              <TrendingUp className="h-6 w-6 text-green-600" />
            </div>
            <span className="text-3xl font-bold text-green-600">
              {stats?.progress?.current_streak || 0}
            </span>
          </div>
          <h3 className="text-lg font-semibold mb-1">Current Streak</h3>
          <p className="text-sm text-slate-600">Days in a row</p>
        </div>

        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-purple-100 w-12 h-12 rounded-lg flex items-center justify-center">
              <Code className="h-6 w-6 text-purple-600" />
            </div>
            <span className="text-3xl font-bold text-purple-600">
              {stats?.progress?.acceptance_rate 
                ? `${stats.progress.acceptance_rate.toFixed(0)}%` 
                : '0%'}
            </span>
          </div>
          <h3 className="text-lg font-semibold mb-1">Acceptance Rate</h3>
          <p className="text-sm text-slate-600">Solutions accepted</p>
        </div>

        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-orange-100 w-12 h-12 rounded-lg flex items-center justify-center">
              <Calendar className="h-6 w-6 text-orange-600" />
            </div>
            <span className="text-3xl font-bold text-orange-600">
              {stats?.progress?.max_streak || 0}
            </span>
          </div>
          <h3 className="text-lg font-semibold mb-1">Max Streak</h3>
          <p className="text-sm text-slate-600">Best performance</p>
        </div>
      </div>

      {/* Difficulty Breakdown */}
      {stats?.progress?.by_difficulty && (
        <div className="bg-white rounded-lg shadow-sm border p-6 mb-8">
          <h2 className="text-2xl font-bold mb-4">Problems by Difficulty</h2>
          <div className="grid md:grid-cols-3 gap-6">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium text-green-600">Easy</span>
                <span className="font-bold text-green-600">
                  {stats.progress.by_difficulty.easy || 0}
                </span>
              </div>
              <div className="w-full bg-slate-200 rounded-full h-2">
                <div
                  className="bg-green-600 h-2 rounded-full"
                  style={{ width: `${Math.min(100, (stats.progress.by_difficulty.easy / 100) * 100)}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium text-yellow-600">Medium</span>
                <span className="font-bold text-yellow-600">
                  {stats.progress.by_difficulty.medium || 0}
                </span>
              </div>
              <div className="w-full bg-slate-200 rounded-full h-2">
                <div
                  className="bg-yellow-600 h-2 rounded-full"
                  style={{ width: `${Math.min(100, (stats.progress.by_difficulty.medium / 100) * 100)}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium text-red-600">Hard</span>
                <span className="font-bold text-red-600">
                  {stats.progress.by_difficulty.hard || 0}
                </span>
              </div>
              <div className="w-full bg-slate-200 rounded-full h-2">
                <div
                  className="bg-red-600 h-2 rounded-full"
                  style={{ width: `${Math.min(100, (stats.progress.by_difficulty.hard / 100) * 100)}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Recent Submissions */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <h2 className="text-2xl font-bold mb-4">Recent Submissions</h2>
        
        {submissions?.submissions && submissions.submissions.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b">
                <tr>
                  <th className="text-left py-3 px-4 font-semibold">Problem</th>
                  <th className="text-left py-3 px-4 font-semibold">Verdict</th>
                  <th className="text-left py-3 px-4 font-semibold">Language</th>
                  <th className="text-left py-3 px-4 font-semibold">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {submissions.submissions.map((sub: any) => (
                  <tr key={sub.submission_id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <Link
                        href={`/problems/${sub.problem_id}`}
                        className="text-blue-600 hover:text-blue-700 font-medium"
                      >
                        {sub.problem_id}
                      </Link>
                    </td>
                    <td className="py-3 px-4">
                      <span className={cn('font-semibold', getVerdictColor(sub.verdict))}>
                        {sub.verdict}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {sub.language}
                    </td>
                    <td className="py-3 px-4 text-slate-600 text-sm">
                      {new Date(sub.submitted_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-8 text-slate-600">
            <p className="mb-4">No submissions yet</p>
            <Link
              href="/problems"
              className="text-blue-600 font-medium hover:text-blue-700"
            >
              Start solving problems →
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
