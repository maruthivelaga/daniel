'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

interface Activity {
  _id: string;
  user_id: string;
  activity_type: string;
  metadata: any;
  created_at: string;
  user?: {
    username: string;
    profile: {
      full_name?: string;
      avatar?: string;
    };
    gamification: {
      title: string;
    };
  };
}

export default function FeedPage() {
  const [feedType, setFeedType] = useState<'personalized' | 'global'>('personalized');
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  useEffect(() => {
    loadFeed();
  }, [feedType, page]);

  const loadFeed = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      
      const endpoint = feedType === 'personalized'
        ? `http://localhost:3001/api/social/feed?page=${page}`
        : `http://localhost:3001/api/social/feed/global?page=${page}`;

      const headers: HeadersInit = feedType === 'personalized'
        ? { 'Authorization': `Bearer ${token}` }
        : {};

      const res = await fetch(endpoint, { headers });
      const data = await res.json();

      if (data.success) {
        setActivities(prev => page === 1 ? data.data.activities : [...prev, ...data.data.activities]);
        setHasMore(data.data.pagination.page < data.data.pagination.pages);
      }
    } catch (error) {
      console.error('Failed to load feed:', error);
    } finally {
      setLoading(false);
    }
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'solved_problem': return '✅';
      case 'started_contest': return '🏁';
      case 'won_badge': return '🏆';
      case 'followed_user': return '👥';
      case 'created_discussion': return '💬';
      case 'posted_comment': return '📝';
      default: return '📌';
    }
  };

  const getActivityMessage = (activity: Activity) => {
    const username = activity.user?.username || 'Unknown User';
    const title = activity.user?.gamification.title || '';

    switch (activity.activity_type) {
      case 'solved_problem':
        return (
          <>
            <Link href={`/profile/${username}`} className="font-semibold text-blue-400 hover:text-blue-300">
              {username}
            </Link>
            <span className="text-gray-400"> ({title})</span> solved{' '}
            <span className="font-semibold">{activity.metadata?.problem_title}</span>
          </>
        );
      
      case 'started_contest':
        return (
          <>
            <Link href={`/profile/${username}`} className="font-semibold text-blue-400 hover:text-blue-300">
              {username}
            </Link>
            <span className="text-gray-400"> ({title})</span> joined contest{' '}
            <span className="font-semibold">{activity.metadata?.contest_name}</span>
          </>
        );
      
      case 'won_badge':
        return (
          <>
            <Link href={`/profile/${username}`} className="font-semibold text-blue-400 hover:text-blue-300">
              {username}
            </Link>
            <span className="text-gray-400"> ({title})</span> earned badge{' '}
            <span className="font-semibold">{activity.metadata?.badge_name}</span>
          </>
        );
      
      case 'followed_user':
        return (
          <>
            <Link href={`/profile/${username}`} className="font-semibold text-blue-400 hover:text-blue-300">
              {username}
            </Link>
            <span className="text-gray-400"> ({title})</span> started following{' '}
            <Link href={`/profile/${activity.metadata?.followed_username}`} className="font-semibold text-blue-400 hover:text-blue-300">
              {activity.metadata?.followed_username}
            </Link>
          </>
        );
      
      case 'created_discussion':
        return (
          <>
            <Link href={`/profile/${username}`} className="font-semibold text-blue-400 hover:text-blue-300">
              {username}
            </Link>
            <span className="text-gray-400"> ({title})</span> created a discussion:{' '}
            <span className="font-semibold">{activity.metadata?.discussion_title}</span>
          </>
        );
      
      case 'posted_comment':
        return (
          <>
            <Link href={`/profile/${username}`} className="font-semibold text-blue-400 hover:text-blue-300">
              {username}
            </Link>
            <span className="text-gray-400"> ({title})</span> commented on{' '}
            <span className="font-semibold">{activity.metadata?.discussion_title}</span>
          </>
        );
      
      default:
        return (
          <>
            <Link href={`/profile/${username}`} className="font-semibold text-blue-400 hover:text-blue-300">
              {username}
            </Link>
            <span className="text-gray-400"> ({title})</span> {activity.activity_type}
          </>
        );
    }
  };

  const formatTimeAgo = (date: string) => {
    const seconds = Math.floor((new Date().getTime() - new Date(date).getTime()) / 1000);
    
    if (seconds < 60) return 'just now';
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
    return new Date(date).toLocaleDateString();
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-6">Activity Feed</h1>

        {/* Feed Type Toggle */}
        <div className="flex gap-4 mb-6">
          <button
            onClick={() => {
              setFeedType('personalized');
              setPage(1);
              setActivities([]);
            }}
            className={`px-6 py-2 rounded-lg font-semibold transition ${
              feedType === 'personalized'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
            }`}
          >
            Following
          </button>
          <button
            onClick={() => {
              setFeedType('global');
              setPage(1);
              setActivities([]);
            }}
            className={`px-6 py-2 rounded-lg font-semibold transition ${
              feedType === 'global'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
            }`}
          >
            Global
          </button>
        </div>

        {/* Activity List */}
        {loading && page === 1 ? (
          <div className="space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="bg-gray-800 rounded-lg p-4 animate-pulse">
                <div className="h-4 bg-gray-700 rounded w-3/4"></div>
                <div className="h-3 bg-gray-700 rounded w-1/4 mt-2"></div>
              </div>
            ))}
          </div>
        ) : activities.length === 0 ? (
          <div className="bg-gray-800 rounded-lg p-8 text-center">
            <p className="text-gray-400 text-lg">
              {feedType === 'personalized'
                ? 'No activity from people you follow. Try following some users!'
                : 'No activity yet. Be the first to do something!'}
            </p>
          </div>
        ) : (
          <>
            <div className="space-y-4">
              {activities.map((activity) => (
                <div
                  key={activity._id}
                  className="bg-gray-800 rounded-lg p-4 hover:bg-gray-750 transition"
                >
                  <div className="flex items-start gap-3">
                    {/* Icon */}
                    <div className="text-2xl">{getActivityIcon(activity.activity_type)}</div>
                    
                    {/* Content */}
                    <div className="flex-1">
                      <div className="text-gray-200">
                        {getActivityMessage(activity)}
                      </div>
                      <div className="text-sm text-gray-500 mt-1">
                        {formatTimeAgo(activity.created_at)}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Load More */}
            {hasMore && (
              <div className="mt-6 text-center">
                <button
                  onClick={() => setPage(prev => prev + 1)}
                  disabled={loading}
                  className="px-6 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? 'Loading...' : 'Load More'}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
