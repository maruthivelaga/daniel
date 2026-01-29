'use client';

import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';

interface AnalyticsChartsProps {
  stats: any;
  submissions?: any[];
}

const COLORS = {
  easy: '#22c55e',
  medium: '#eab308',
  hard: '#ef4444',
  accepted: '#10b981',
  failed: '#f87171'
};

export function AnalyticsCharts({ stats, submissions }: AnalyticsChartsProps) {
  // Difficulty distribution data
  const difficultyData = [
    {
      name: 'Easy',
      value: stats?.progress?.by_difficulty?.easy || 0,
      color: COLORS.easy
    },
    {
      name: 'Medium',
      value: stats?.progress?.by_difficulty?.medium || 0,
      color: COLORS.medium
    },
    {
      name: 'Hard',
      value: stats?.progress?.by_difficulty?.hard || 0,
      color: COLORS.hard
    }
  ];

  // Submission trend data (last 7 days)
  const getTrendData = () => {
    if (!submissions || submissions.length === 0) return [];

    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - i));
      return {
        date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        accepted: 0,
        failed: 0
      };
    });

    submissions.forEach((sub: any) => {
      const subDate = new Date(sub.submitted_at);
      const dayIndex = last7Days.findIndex(day => {
        const d = new Date(day.date + ', 2024');
        return d.toDateString() === subDate.toDateString();
      });

      if (dayIndex !== -1) {
        if (sub.verdict === 'ACCEPTED') {
          last7Days[dayIndex].accepted++;
        } else {
          last7Days[dayIndex].failed++;
        }
      }
    });

    return last7Days;
  };

  const trendData = getTrendData();

  // Language usage data
  const getLanguageData = () => {
    if (!submissions || submissions.length === 0) return [];

    const langCount: Record<string, number> = {};
    submissions.forEach((sub: any) => {
      const lang = sub.language || 'unknown';
      langCount[lang] = (langCount[lang] || 0) + 1;
    });

    return Object.entries(langCount).map(([name, value]) => ({
      name: name.charAt(0).toUpperCase() + name.slice(1),
      value
    }));
  };

  const languageData = getLanguageData();

  return (
    <div className="space-y-8">
      {/* Difficulty Distribution - Pie Chart */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <h3 className="text-lg font-semibold mb-4">Problems Solved by Difficulty</h3>
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie
              data={difficultyData}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={({ name, value }) => `${name}: ${value}`}
              outerRadius={100}
              fill="#8884d8"
              dataKey="value"
            >
              {difficultyData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </div>

      {/* Submission Trend - Line Chart */}
      {trendData.length > 0 && (
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h3 className="text-lg font-semibold mb-4">Submission Trend (Last 7 Days)</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line
                type="monotone"
                dataKey="accepted"
                stroke={COLORS.accepted}
                strokeWidth={2}
                name="Accepted"
              />
              <Line
                type="monotone"
                dataKey="failed"
                stroke={COLORS.failed}
                strokeWidth={2}
                name="Failed"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Language Distribution - Bar Chart */}
      {languageData.length > 0 && (
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h3 className="text-lg font-semibold mb-4">Language Usage</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={languageData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="value" fill="#3b82f6" name="Submissions" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Acceptance Rate Progress */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <h3 className="text-lg font-semibold mb-4">Overall Performance</h3>
        <div className="space-y-4">
          <div>
            <div className="flex justify-between text-sm mb-2">
              <span className="font-medium">Acceptance Rate</span>
              <span className="text-gray-600">
                {stats?.progress?.acceptance_rate?.toFixed(1) || 0}%
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3">
              <div
                className="bg-green-600 h-3 rounded-full transition-all duration-500"
                style={{ width: `${stats?.progress?.acceptance_rate || 0}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-sm mb-2">
              <span className="font-medium">Easy Problems</span>
              <span className="text-gray-600">
                {stats?.progress?.by_difficulty?.easy || 0}
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3">
              <div
                className="bg-green-500 h-3 rounded-full transition-all duration-500"
                style={{
                  width: `${Math.min(
                    100,
                    ((stats?.progress?.by_difficulty?.easy || 0) / 50) * 100
                  )}%`
                }}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-sm mb-2">
              <span className="font-medium">Medium Problems</span>
              <span className="text-gray-600">
                {stats?.progress?.by_difficulty?.medium || 0}
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3">
              <div
                className="bg-yellow-500 h-3 rounded-full transition-all duration-500"
                style={{
                  width: `${Math.min(
                    100,
                    ((stats?.progress?.by_difficulty?.medium || 0) / 100) * 100
                  )}%`
                }}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-sm mb-2">
              <span className="font-medium">Hard Problems</span>
              <span className="text-gray-600">
                {stats?.progress?.by_difficulty?.hard || 0}
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3">
              <div
                className="bg-red-500 h-3 rounded-full transition-all duration-500"
                style={{
                  width: `${Math.min(
                    100,
                    ((stats?.progress?.by_difficulty?.hard || 0) / 50) * 100
                  )}%`
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg p-6 text-white">
        <h3 className="text-xl font-bold mb-4">Your Journey</h3>
        <div className="grid md:grid-cols-4 gap-4">
          <div className="text-center">
            <div className="text-3xl font-bold">
              {stats?.progress?.problems_solved || 0}
            </div>
            <div className="text-sm opacity-90">Total Solved</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold">
              {stats?.progress?.current_streak || 0}
            </div>
            <div className="text-sm opacity-90">Day Streak</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold">
              {submissions?.length || 0}
            </div>
            <div className="text-sm opacity-90">Submissions</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold">
              {stats?.global_ranking || 'N/A'}
            </div>
            <div className="text-sm opacity-90">Global Rank</div>
          </div>
        </div>
      </div>
    </div>
  );
}
