'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';

interface UserProfile {
  _id?: string;
  username: string;
  profile: {
    full_name?: string;
    bio?: string;
    avatar?: string;
    location?: string;
  };
  gamification: {
    xp: number;
    level: number;
    title: string;
    badges: string[];
  };
  social: {
    follower_count: number;
    following_count: number;
    reputation: number;
    social_links?: {
      github?: string;
      linkedin?: string;
      twitter?: string;
    };
  };
  stats: {
    total_submissions: number;
    contest_rating: number;
    contest_participated: number;
  };
  progress: {
    total_solved: number;
    easy_solved: number;
    medium_solved: number;
    hard_solved: number;
  };
  rank?: number;
  recent_submissions?: any[];
  recent_activities?: any[];
}

export default function ProfilePage() {
  const params = useParams();
  const username = params?.username as string;
  
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [stats, setStats] = useState<any>(null);
  const [solved, setSolved] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'stats' | 'solved' | 'badges'>('overview');
  const [isFollowing, setIsFollowing] = useState(false);

  useEffect(() => {
    if (username) {
      loadProfile();
    }
  }, [username]);

  const loadProfile = async () => {
    try {
      setLoading(true);
      
      const [profileRes, statsRes, solvedRes] = await Promise.all([
        fetch(`http://localhost:3001/api/profile/${username}`),
        fetch(`http://localhost:3001/api/profile/${username}/stats`),
        fetch(`http://localhost:3001/api/profile/${username}/solved?limit=10`)
      ]);

      const profileData = await profileRes.json();
      const statsData = await statsRes.json();
      const solvedData = await solvedRes.json();

      if (profileData.success) setProfile(profileData.data);
      if (statsData.success) setStats(statsData.data);
      if (solvedData.success) setSolved(solvedData.data.problems);
    } catch (error) {
      console.error('Failed to load profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFollow = async () => {
    try {
      const token = localStorage.getItem('token');
      const method = isFollowing ? 'DELETE' : 'POST';
      
      const res = await fetch(`http://localhost:3001/api/social/follow/${profile?._id}`, {
        method,
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await res.json();
      if (data.success) {
        setIsFollowing(!isFollowing);
        if (profile) {
          setProfile({
            ...profile,
            social: {
              ...profile.social,
              follower_count: data.data.follower_count
            }
          });
        }
      }
    } catch (error) {
      console.error('Failed to toggle follow:', error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 text-white p-8">
        <div className="max-w-6xl mx-auto">
          <div className="animate-pulse">
            <div className="h-32 bg-gray-800 rounded-lg mb-6"></div>
            <div className="h-96 bg-gray-800 rounded-lg"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-gray-900 text-white p-8">
        <div className="max-w-6xl mx-auto text-center">
          <h1 className="text-2xl font-bold mb-4">User not found</h1>
          <p className="text-gray-400">The profile you're looking for doesn't exist.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white p-8">
      <div className="max-w-6xl mx-auto">
        {/* Profile Header */}
        <div className="bg-gray-800 rounded-lg p-8 mb-6">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-6">
              {/* Avatar */}
              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-3xl font-bold">
                {profile.username.charAt(0).toUpperCase()}
              </div>
              
              {/* User Info */}
              <div>
                <h1 className="text-3xl font-bold mb-2">{profile.profile.full_name || profile.username}</h1>
                <p className="text-gray-400 mb-2">@{profile.username}</p>
                <div className="flex items-center gap-4 text-sm">
                  <span className="px-3 py-1 bg-purple-600 rounded-full">{profile.gamification.title}</span>
                  <span className="text-gray-400">Level {profile.gamification.level}</span>
                  <span className="text-yellow-500">⭐ {profile.gamification.xp.toLocaleString()} XP</span>
                  {profile.rank && <span className="text-gray-400">Rank #{profile.rank}</span>}
                </div>
                {profile.profile.bio && (
                  <p className="text-gray-300 mt-3 max-w-2xl">{profile.profile.bio}</p>
                )}
                {profile.profile.location && (
                  <p className="text-gray-400 mt-2">📍 {profile.profile.location}</p>
                )}
              </div>
            </div>

            {/* Follow Button */}
            <button
              onClick={handleFollow}
              className={`px-6 py-2 rounded-lg font-semibold transition ${
                isFollowing
                  ? 'bg-gray-700 hover:bg-gray-600'
                  : 'bg-blue-600 hover:bg-blue-700'
              }`}
            >
              {isFollowing ? 'Following' : 'Follow'}
            </button>
          </div>

          {/* Social Stats */}
          <div className="flex gap-8 mt-6 pt-6 border-t border-gray-700">
            <div className="text-center">
              <div className="text-2xl font-bold">{profile.social.follower_count}</div>
              <div className="text-gray-400 text-sm">Followers</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold">{profile.social.following_count}</div>
              <div className="text-gray-400 text-sm">Following</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold">{profile.social.reputation}</div>
              <div className="text-gray-400 text-sm">Reputation</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold">{profile.stats.contest_rating}</div>
              <div className="text-gray-400 text-sm">Contest Rating</div>
            </div>
          </div>

          {/* Social Links */}
          {profile.social.social_links && (
            <div className="flex gap-4 mt-6">
              {profile.social.social_links.github && (
                <a
                  href={`https://github.com/${profile.social.social_links.github}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-400 hover:text-blue-300"
                >
                  GitHub
                </a>
              )}
              {profile.social.social_links.linkedin && (
                <a
                  href={`https://linkedin.com/in/${profile.social.social_links.linkedin}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-400 hover:text-blue-300"
                >
                  LinkedIn
                </a>
              )}
              {profile.social.social_links.twitter && (
                <a
                  href={`https://twitter.com/${profile.social.social_links.twitter}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-400 hover:text-blue-300"
                >
                  Twitter
                </a>
              )}
            </div>
          )}
        </div>

        {/* Tabs */}
        <div className="flex gap-4 mb-6 border-b border-gray-700">
          {(['overview', 'stats', 'solved', 'badges'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 font-semibold transition ${
                activeTab === tab
                  ? 'border-b-2 border-blue-500 text-blue-500'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Progress Card */}
            <div className="bg-gray-800 rounded-lg p-6">
              <h3 className="text-xl font-bold mb-4">Problems Solved</h3>
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-green-400">Easy</span>
                    <span>{profile.progress.easy_solved}</span>
                  </div>
                  <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-green-500"
                      style={{ width: `${(profile.progress.easy_solved / profile.progress.total_solved) * 100}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-yellow-400">Medium</span>
                    <span>{profile.progress.medium_solved}</span>
                  </div>
                  <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-yellow-500"
                      style={{ width: `${(profile.progress.medium_solved / profile.progress.total_solved) * 100}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-red-400">Hard</span>
                    <span>{profile.progress.hard_solved}</span>
                  </div>
                  <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-red-500"
                      style={{ width: `${(profile.progress.hard_solved / profile.progress.total_solved) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
              <div className="mt-4 pt-4 border-t border-gray-700">
                <div className="text-3xl font-bold">{profile.progress.total_solved}</div>
                <div className="text-gray-400">Total Solved</div>
              </div>
            </div>

            {/* Recent Activity */}
            <div className="bg-gray-800 rounded-lg p-6">
              <h3 className="text-xl font-bold mb-4">Recent Activity</h3>
              <div className="space-y-3">
                {profile.recent_activities?.slice(0, 5).map((activity: any, index: number) => (
                  <div key={index} className="flex items-center gap-3 text-sm">
                    <span className="text-gray-400">{new Date(activity.created_at).toLocaleDateString()}</span>
                    <span className="text-gray-300">{activity.activity_type}</span>
                  </div>
                ))}
                {(!profile.recent_activities || profile.recent_activities.length === 0) && (
                  <p className="text-gray-500">No recent activity</p>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'stats' && stats && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Difficulty Stats */}
            <div className="bg-gray-800 rounded-lg p-6">
              <h3 className="text-xl font-bold mb-4">By Difficulty</h3>
              <div className="space-y-2">
                {stats.by_difficulty.map((item: any) => (
                  <div key={item._id} className="flex justify-between items-center">
                    <span className="capitalize">{item._id}</span>
                    <span className="font-semibold">{item.count}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Category Stats */}
            <div className="bg-gray-800 rounded-lg p-6">
              <h3 className="text-xl font-bold mb-4">By Category</h3>
              <div className="space-y-2">
                {stats.by_category.slice(0, 5).map((item: any) => (
                  <div key={item._id} className="flex justify-between items-center">
                    <span>{item._id}</span>
                    <span className="font-semibold">{item.count}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Language Stats */}
            <div className="bg-gray-800 rounded-lg p-6">
              <h3 className="text-xl font-bold mb-4">Languages Used</h3>
              <div className="space-y-2">
                {stats.by_language.map((item: any) => (
                  <div key={item._id} className="flex justify-between items-center">
                    <span className="capitalize">{item._id}</span>
                    <span className="font-semibold">{item.count}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Submission Trends */}
            <div className="bg-gray-800 rounded-lg p-6">
              <h3 className="text-xl font-bold mb-4">Submission Trends</h3>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span>Last 7 Days</span>
                  <span className="font-semibold">{stats.submission_trends.last_7_days}</span>
                </div>
                <div className="flex justify-between">
                  <span>Last 30 Days</span>
                  <span className="font-semibold">{stats.submission_trends.last_30_days}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'solved' && (
          <div className="bg-gray-800 rounded-lg p-6">
            <h3 className="text-xl font-bold mb-4">Solved Problems</h3>
            <div className="space-y-2">
              {solved.map((problem: any) => (
                <div
                  key={problem._id}
                  className="flex items-center justify-between p-3 bg-gray-700 rounded-lg hover:bg-gray-600 transition"
                >
                  <div className="flex items-center gap-4">
                    <span className={`px-2 py-1 rounded text-xs font-semibold ${
                      problem.difficulty === 'easy' ? 'bg-green-600' :
                      problem.difficulty === 'medium' ? 'bg-yellow-600' : 'bg-red-600'
                    }`}>
                      {problem.difficulty}
                    </span>
                    <span>{problem.title}</span>
                  </div>
                  <span className="text-sm text-gray-400">{problem.category}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'badges' && (
          <div className="bg-gray-800 rounded-lg p-6">
            <h3 className="text-xl font-bold mb-4">Badges ({profile.gamification.badges.length})</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {profile.gamification.badges.map((badge: string, index: number) => (
                <div
                  key={index}
                  className="bg-gray-700 rounded-lg p-4 text-center"
                >
                  <div className="text-3xl mb-2">🏆</div>
                  <div className="text-sm font-semibold">{badge}</div>
                </div>
              ))}
              {profile.gamification.badges.length === 0 && (
                <p className="text-gray-500 col-span-full text-center py-8">No badges yet</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
