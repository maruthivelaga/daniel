'use client';

import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { useAuthStore } from '@/store/authStore';
import { Clock, Users, Trophy, Calendar } from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:3001/api';

interface ContestDetailProps {
  params: Promise<{ id: string }>;
}

export default function ContestDetailPage({ params }: ContestDetailProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { token } = useAuthStore();
  const [contestId, setContestId] = useState<string>('');
  const [timeRemaining, setTimeRemaining] = useState<{
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
  } | null>(null);

  useEffect(() => {
    params.then((p) => setContestId(p.id));
  }, [params]);

  // Fetch contest details
  const { data: contestData, isLoading } = useQuery({
    queryKey: ['contest', contestId],
    queryFn: async () => {
      const { data } = await axios.get(`${API_BASE}/contests/${contestId}`);
      return data.data;
    },
    enabled: !!contestId
  });

  // Fetch leaderboard
  const { data: leaderboardData } = useQuery({
    queryKey: ['contest-leaderboard', contestId],
    queryFn: async () => {
      const { data } = await axios.get(`${API_BASE}/contests/${contestId}/leaderboard`);
      return data.data;
    },
    enabled: !!contestId && contestData?.status !== 'upcoming'
  });

  // Register mutation
  const registerMutation = useMutation({
    mutationFn: async () => {
      const { data } = await axios.post(
        `${API_BASE}/contests/${contestId}/register`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contest', contestId] });
      alert('Successfully registered for contest!');
    },
    onError: (error: any) => {
      alert(error.response?.data?.message || 'Failed to register');
    }
  });

  // Live countdown timer
  useEffect(() => {
    if (!contestData) return;

    const calculateTimeRemaining = () => {
      const now = new Date().getTime();
      const targetTime = contestData.status === 'upcoming' 
        ? new Date(contestData.start_time).getTime()
        : new Date(contestData.end_time).getTime();
      
      const difference = targetTime - now;

      if (difference <= 0) {
        setTimeRemaining({ days: 0, hours: 0, minutes: 0, seconds: 0 });
        return;
      }

      const days = Math.floor(difference / (1000 * 60 * 60 * 24));
      const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((difference % (1000 * 60)) / 1000);

      setTimeRemaining({ days, hours, minutes, seconds });
    };

    calculateTimeRemaining();
    const interval = setInterval(calculateTimeRemaining, 1000);

    return () => clearInterval(interval);
  }, [contestData]);

  if (isLoading || !contestId) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-6xl mx-auto px-4">
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading contest...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!contestData) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-6xl mx-auto px-4">
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <p className="text-gray-600">Contest not found</p>
          </div>
        </div>
      </div>
    );
  }

  const getStatusBadge = () => {
    const styles = {
      upcoming: 'bg-blue-100 text-blue-800',
      active: 'bg-green-100 text-green-800',
      completed: 'bg-gray-100 text-gray-800'
    };
    return (
      <span className={`px-4 py-2 rounded-full text-sm font-medium ${styles[contestData.status]}`}>
        {contestData.status.toUpperCase()}
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-lg p-8 mb-6">
          <div className="flex items-start justify-between mb-4">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-3">
                <h1 className="text-3xl font-bold text-gray-900">{contestData.title}</h1>
                {getStatusBadge()}
                <span className={`px-3 py-1 rounded text-sm ${
                  contestData.type === 'global' 
                    ? 'bg-purple-100 text-purple-800' 
                    : 'bg-orange-100 text-orange-800'
                }`}>
                  {contestData.type === 'global' ? '🌍 Global' : '📍 Local'}
                </span>
              </div>
              
              {contestData.description && (
                <p className="text-gray-600 mb-4">{contestData.description}</p>
              )}

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div className="flex items-center gap-2 text-gray-600">
                  <Calendar className="h-5 w-5" />
                  <div>
                    <div className="font-medium">Start Time</div>
                    <div>{new Date(contestData.start_time).toLocaleString()}</div>
                  </div>
                </div>
                
                <div className="flex items-center gap-2 text-gray-600">
                  <Clock className="h-5 w-5" />
                  <div>
                    <div className="font-medium">Duration</div>
                    <div>{contestData.duration_minutes} minutes</div>
                  </div>
                </div>
                
                <div className="flex items-center gap-2 text-gray-600">
                  <Trophy className="h-5 w-5" />
                  <div>
                    <div className="font-medium">Problems</div>
                    <div>{contestData.problems.length}</div>
                  </div>
                </div>
                
                <div className="flex items-center gap-2 text-gray-600">
                  <Users className="h-5 w-5" />
                  <div>
                    <div className="font-medium">Participants</div>
                    <div>{contestData.participants?.length || 0}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Live Timer */}
          {(contestData.status === 'upcoming' || contestData.status === 'active') && timeRemaining && (
            <div className="mt-6 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg p-6 text-white">
              <h3 className="text-lg font-semibold mb-3">
                {contestData.status === 'upcoming' ? 'Starts in:' : 'Ends in:'}
              </h3>
              <div className="grid grid-cols-4 gap-4 text-center">
                <div>
                  <div className="text-4xl font-bold">{timeRemaining.days}</div>
                  <div className="text-sm opacity-90">Days</div>
                </div>
                <div>
                  <div className="text-4xl font-bold">{timeRemaining.hours}</div>
                  <div className="text-sm opacity-90">Hours</div>
                </div>
                <div>
                  <div className="text-4xl font-bold">{timeRemaining.minutes}</div>
                  <div className="text-sm opacity-90">Minutes</div>
                </div>
                <div>
                  <div className="text-4xl font-bold">{timeRemaining.seconds}</div>
                  <div className="text-sm opacity-90">Seconds</div>
                </div>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="mt-6 flex gap-4">
            {contestData.status === 'upcoming' && token && (
              <button
                onClick={() => registerMutation.mutate()}
                disabled={registerMutation.isPending}
                className="bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 disabled:opacity-50 font-medium"
              >
                {registerMutation.isPending ? 'Registering...' : 'Register Now'}
              </button>
            )}
            
            {contestData.status === 'active' && (
              <button
                onClick={() => router.push(`/problems/${contestData.problems[0]?.problem_id}`)}
                className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 font-medium"
              >
                Start Contest
              </button>
            )}
          </div>
        </div>

        {/* Problems List */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <h2 className="text-xl font-bold mb-4">Contest Problems</h2>
          <div className="space-y-3">
            {contestData.problems.map((problem: any, index: number) => (
              <div
                key={problem.problem_id}
                className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 cursor-pointer"
                onClick={() => router.push(`/problems/${problem.problem_id}`)}
              >
                <div className="flex items-center gap-4">
                  <div className="text-lg font-bold text-gray-400">{String.fromCharCode(65 + index)}</div>
                  <div>
                    <div className="font-medium text-gray-900">
                      {problem.problem?.title || problem.problem_id}
                    </div>
                    {problem.problem?.difficulty && (
                      <span className={`text-sm ${
                        problem.problem.difficulty === 'easy' ? 'text-green-600' :
                        problem.problem.difficulty === 'medium' ? 'text-yellow-600' :
                        'text-red-600'
                      }`}>
                        {problem.problem.difficulty}
                      </span>
                    )}
                  </div>
                </div>
                <div className="text-gray-600 font-medium">{problem.points} points</div>
              </div>
            ))}
          </div>
        </div>

        {/* Leaderboard */}
        {contestData.status !== 'upcoming' && leaderboardData && leaderboardData.length > 0 && (
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-xl font-bold mb-4">Leaderboard</h2>
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Rank</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Username</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Score</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Finish Time</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {leaderboardData.slice(0, 50).map((participant: any) => (
                    <tr key={participant.rank} className={participant.rank <= 3 ? 'bg-yellow-50' : ''}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          {participant.rank <= 3 && (
                            <span className="text-xl">
                              {participant.rank === 1 ? '🥇' : participant.rank === 2 ? '🥈' : '🥉'}
                            </span>
                          )}
                          <span className="font-medium">{participant.rank}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="font-medium text-gray-900">{participant.username}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-blue-600 font-bold">{participant.score}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {participant.finish_time ? new Date(participant.finish_time).toLocaleString() : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
