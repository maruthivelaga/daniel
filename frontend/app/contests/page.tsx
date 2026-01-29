'use client';

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import Link from 'next/link';
import { Navigation } from '@/components/Navigation';
import api from '@/lib/api';

interface Contest {
  _id: string;
  title: string;
  description: string;
  startTime: string;
  endTime: string;
  duration: number;
  problems: string[];
  type: 'Weekly' | 'Biweekly' | 'Sprint' | 'Monthly' | 'Mega';
  difficulty: 'Easy' | 'Medium' | 'Hard' | 'Mixed';
  registrationDeadline: string;
}

interface CodeforcesContest {
  id: number;
  name: string;
  type: string;
  phase: string;
  startTimeSeconds?: number;
  durationSeconds: number;
  relativeTimeSeconds?: number;
}

export default function ContestsPage() {
  const [showCodeforces, setShowCodeforces] = useState(true);

  // Fetch local contests
  const { data: localContests = [], isLoading: isLoadingLocal } = useQuery<Contest[]>({
    queryKey: ['contests'],
    queryFn: async () => {
      const response = await api.get('/contests');
      return response.data.data.contests;
    },
  });

  // Fetch Codeforces contests
  const { data: codeforcesContests = [], isLoading: isLoadingCodeforces } = useQuery<CodeforcesContest[]>({
    queryKey: ['codeforces-contests'],
    queryFn: async () => {
      const response = await api.get('/contests/external/codeforces/upcoming');
      return response.data.data;
    },
    enabled: showCodeforces,
  });

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatCodeforcesDate = (timestamp?: number) => {
    if (!timestamp) return 'TBA';
    return new Date(timestamp * 1000).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  };

  const formatCodeforcesDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
  };

  const getStatusBadge = (startTime: string, endTime: string) => {
    const now = new Date();
    const start = new Date(startTime);
    const end = new Date(endTime);

    if (now < start) {
      return <span className="px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">Upcoming</span>;
    } else if (now >= start && now <= end) {
      return <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">Live</span>;
    } else {
      return <span className="px-2 py-1 text-xs font-semibold rounded-full bg-gray-100 text-gray-800">Ended</span>;
    }
  };

  const getCodeforcesStatusBadge = (phase: string) => {
    const phaseColors: Record<string, string> = {
      'BEFORE': 'bg-blue-100 text-blue-800',
      'CODING': 'bg-green-100 text-green-800',
      'FINISHED': 'bg-gray-100 text-gray-800',
    };
    
    return (
      <span className={`px-2 py-1 text-xs font-semibold rounded-full ${phaseColors[phase] || 'bg-gray-100 text-gray-800'}`}>
        {phase === 'BEFORE' ? 'Upcoming' : phase === 'CODING' ? 'Live' : 'Ended'}
      </span>
    );
  };

  const getTypeBadge = (type: string) => {
    const typeColors: Record<string, string> = {
      'Weekly': 'bg-purple-100 text-purple-800',
      'Biweekly': 'bg-indigo-100 text-indigo-800',
      'Sprint': 'bg-yellow-100 text-yellow-800',
      'Monthly': 'bg-pink-100 text-pink-800',
      'Mega': 'bg-red-100 text-red-800',
    };

    return (
      <span className={`px-2 py-1 text-xs font-semibold rounded-full ${typeColors[type] || 'bg-gray-100 text-gray-800'}`}>
        {type}
      </span>
    );
  };

  const getDifficultyBadge = (difficulty: string) => {
    const difficultyColors: Record<string, string> = {
      'Easy': 'bg-green-100 text-green-800',
      'Medium': 'bg-yellow-100 text-yellow-800',
      'Hard': 'bg-red-100 text-red-800',
      'Mixed': 'bg-gray-100 text-gray-800',
    };

    return (
      <span className={`px-2 py-1 text-xs font-semibold rounded-full ${difficultyColors[difficulty] || 'bg-gray-100 text-gray-800'}`}>
        {difficulty}
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Contests</h1>
            <p className="mt-2 text-gray-600">Participate in coding contests and compete with others</p>
          </div>
          
          <label className="flex items-center space-x-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showCodeforces}
              onChange={(e) => setShowCodeforces(e.target.checked)}
              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            <span className="text-sm font-medium text-gray-700">Show Codeforces Contests</span>
          </label>
        </div>

        {/* Codeforces Contests Section */}
        {showCodeforces && (
          <div className="mb-12">
            <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center">
              <span className="w-1 h-6 bg-red-500 mr-3"></span>
              Codeforces Contests
            </h2>

            {isLoadingCodeforces ? (
              <div className="text-center py-12">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
                <p className="mt-2 text-gray-600">Loading Codeforces contests...</p>
              </div>
            ) : codeforcesContests.length === 0 ? (
              <div className="bg-white rounded-lg shadow p-8 text-center">
                <p className="text-gray-500">No upcoming Codeforces contests</p>
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {codeforcesContests.map((contest) => (
                  <a
                    key={contest.id}
                    href={`https://codeforces.com/contest/${contest.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block bg-white rounded-lg shadow hover:shadow-lg transition-shadow border-l-4 border-red-500 p-6 cursor-pointer"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <h3 className="text-lg font-semibold text-gray-900 flex-1">{contest.name}</h3>
                      <svg
                        className="w-5 h-5 text-gray-400 flex-shrink-0 ml-2"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                        />
                      </svg>
                    </div>

                    <div className="space-y-2 mb-4">
                      <div className="flex items-center space-x-2">
                        {getCodeforcesStatusBadge(contest.phase)}
                        <span className="px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">
                          {contest.type}
                        </span>
                      </div>
                      
                      <div className="text-sm text-gray-600">
                        <p className="flex items-center">
                          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                          Start: {formatCodeforcesDate(contest.startTimeSeconds)}
                        </p>
                        <p className="flex items-center mt-1">
                          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          Duration: {formatCodeforcesDuration(contest.durationSeconds)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center text-xs text-gray-500 mt-4 pt-4 border-t">
                      <span className="font-medium text-red-600">Click to open on Codeforces →</span>
                    </div>
                  </a>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Local/Platform Contests Section */}
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center">
            <span className="w-1 h-6 bg-blue-500 mr-3"></span>
            Platform Contests
          </h2>

          {isLoadingLocal ? (
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
              <p className="mt-2 text-gray-600">Loading contests...</p>
            </div>
          ) : localContests.length === 0 ? (
            <div className="bg-white rounded-lg shadow p-8 text-center">
              <p className="text-gray-500">No contests available yet</p>
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {localContests.map((contest) => (
                <Link
                  key={contest._id}
                  href={`/contests/${contest._id}`}
                  className="block bg-white rounded-lg shadow hover:shadow-lg transition-shadow border-l-4 border-blue-500 p-6"
                >
                  <div className="flex items-start justify-between mb-3">
                    <h3 className="text-lg font-semibold text-gray-900">{contest.title}</h3>
                    {getStatusBadge(contest.startTime, contest.endTime)}
                  </div>

                  <p className="text-gray-600 text-sm mb-4 line-clamp-2">{contest.description}</p>

                  <div className="space-y-2 mb-4">
                    <div className="flex items-center space-x-2">
                      {getTypeBadge(contest.type)}
                      {getDifficultyBadge(contest.difficulty)}
                    </div>
                    
                    <div className="text-sm text-gray-600">
                      <p className="flex items-center">
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        Start: {formatDate(contest.startTime)}
                      </p>
                      <p className="flex items-center mt-1">
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        Duration: {formatDuration(contest.duration)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-sm text-gray-500 mt-4 pt-4 border-t">
                    <span>{contest.problems.length} problems</span>
                    <span className="text-blue-600 font-medium">View Contest →</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
