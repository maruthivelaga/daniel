'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { useAuthStore } from '@/store/authStore';
import { MessageSquare, ThumbsUp, Reply, Trash2 } from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:3001/api';

interface DiscussionsProps {
  problemId: string;
}

export function Discussions({ problemId }: DiscussionsProps) {
  const queryClient = useQueryClient();
  const { token, user } = useAuthStore();
  const [showNewDiscussion, setShowNewDiscussion] = useState(false);
  const [sortBy, setSortBy] = useState<'recent' | 'popular'>('recent');
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  
  const [newDiscussion, setNewDiscussion] = useState({
    title: '',
    content: '',
    type: 'question'
  });
  
  const [replyContent, setReplyContent] = useState('');

  // Fetch discussions
  const { data: discussions, isLoading } = useQuery({
    queryKey: ['discussions', problemId, sortBy],
    queryFn: async () => {
      const { data } = await axios.get(`${API_BASE}/discussions/${problemId}?sort=${sortBy}`);
      return data.data;
    }
  });

  // Create discussion mutation
  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await axios.post(
        `${API_BASE}/discussions`,
        data,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['discussions', problemId] });
      setNewDiscussion({ title: '', content: '', type: 'question' });
      setShowNewDiscussion(false);
    }
  });

  // Reply mutation
  const replyMutation = useMutation({
    mutationFn: async ({ discussionId, content }: { discussionId: string; content: string }) => {
      const response = await axios.post(
        `${API_BASE}/discussions/${discussionId}/reply`,
        { content },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['discussions', problemId] });
      setReplyContent('');
      setReplyingTo(null);
    }
  });

  // Upvote mutation
  const upvoteMutation = useMutation({
    mutationFn: async (discussionId: string) => {
      const response = await axios.post(
        `${API_BASE}/discussions/${discussionId}/upvote`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['discussions', problemId] });
    }
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (discussionId: string) => {
      const response = await axios.delete(
        `${API_BASE}/discussions/${discussionId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['discussions', problemId] });
    }
  });

  const handleCreateDiscussion = () => {
    if (!token) {
      alert('Please login to create a discussion');
      return;
    }
    createMutation.mutate({
      problem_id: problemId,
      ...newDiscussion
    });
  };

  const handleReply = (discussionId: string) => {
    if (!token) {
      alert('Please login to reply');
      return;
    }
    if (!replyContent.trim()) return;
    
    replyMutation.mutate({ discussionId, content: replyContent });
  };

  const getTypeColor = (type: string) => {
    const colors = {
      question: 'bg-blue-100 text-blue-800',
      solution: 'bg-green-100 text-green-800',
      tip: 'bg-yellow-100 text-yellow-800',
      bug: 'bg-red-100 text-red-800'
    };
    return colors[type as keyof typeof colors] || colors.question;
  };

  return (
    <div className="mt-8">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <MessageSquare className="h-6 w-6" />
          Discussions ({discussions?.length || 0})
        </h2>
        
        <div className="flex items-center gap-4">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="border rounded-lg px-3 py-2 text-sm"
          >
            <option value="recent">Most Recent</option>
            <option value="popular">Most Popular</option>
          </select>
          
          {token && (
            <button
              onClick={() => setShowNewDiscussion(!showNewDiscussion)}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 text-sm"
            >
              New Discussion
            </button>
          )}
        </div>
      </div>

      {/* New Discussion Form */}
      {showNewDiscussion && (
        <div className="bg-white border rounded-lg p-6 mb-6 shadow-sm">
          <h3 className="font-semibold mb-4">Create New Discussion</h3>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Type</label>
              <select
                value={newDiscussion.type}
                onChange={(e) => setNewDiscussion({ ...newDiscussion, type: e.target.value })}
                className="border rounded-lg px-3 py-2 w-full"
              >
                <option value="question">Question</option>
                <option value="solution">Solution</option>
                <option value="tip">Tip</option>
                <option value="bug">Bug Report</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-2">Title</label>
              <input
                type="text"
                value={newDiscussion.title}
                onChange={(e) => setNewDiscussion({ ...newDiscussion, title: e.target.value })}
                placeholder="Enter a descriptive title..."
                className="border rounded-lg px-3 py-2 w-full"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-2">Content</label>
              <textarea
                value={newDiscussion.content}
                onChange={(e) => setNewDiscussion({ ...newDiscussion, content: e.target.value })}
                rows={4}
                placeholder="Share your thoughts..."
                className="border rounded-lg px-3 py-2 w-full"
              />
            </div>
            
            <div className="flex gap-3">
              <button
                onClick={handleCreateDiscussion}
                disabled={!newDiscussion.title || !newDiscussion.content || createMutation.isPending}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                Post Discussion
              </button>
              <button
                onClick={() => setShowNewDiscussion(false)}
                className="border px-4 py-2 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Discussions List */}
      {isLoading ? (
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
        </div>
      ) : discussions && discussions.length > 0 ? (
        <div className="space-y-4">
          {discussions.map((discussion: any) => (
            <div key={discussion._id} className="bg-white border rounded-lg p-6 shadow-sm">
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${getTypeColor(discussion.type)}`}>
                      {discussion.type}
                    </span>
                    <h3 className="text-lg font-semibold">{discussion.title}</h3>
                  </div>
                  
                  <p className="text-gray-700 mb-3">{discussion.content}</p>
                  
                  <div className="flex items-center gap-4 text-sm text-gray-500">
                    <span>by {discussion.user_id?.username || 'Unknown'}</span>
                    <span>•</span>
                    <span>{new Date(discussion.created_at).toLocaleDateString()}</span>
                    <span>•</span>
                    <span>{discussion.reply_count} replies</span>
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  {token && (
                    <button
                      onClick={() => upvoteMutation.mutate(discussion._id)}
                      className={`flex items-center gap-1 px-3 py-1 rounded ${
                        discussion.upvotes?.includes(user?.user_id)
                          ? 'bg-blue-100 text-blue-600'
                          : 'hover:bg-gray-100'
                      }`}
                    >
                      <ThumbsUp className="h-4 w-4" />
                      <span>{discussion.upvote_count}</span>
                    </button>
                  )}
                  
                  {user && (discussion.user_id?._id === user.user_id || user.role === 'admin') && (
                    <button
                      onClick={() => {
                        if (confirm('Delete this discussion?')) {
                          deleteMutation.mutate(discussion._id);
                        }
                      }}
                      className="text-red-600 hover:bg-red-50 p-2 rounded"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Replies */}
              {discussion.replies && discussion.replies.length > 0 && (
                <div className="mt-4 pl-6 border-l-2 space-y-3">
                  {discussion.replies.map((reply: any) => (
                    <div key={reply._id} className="bg-gray-50 rounded-lg p-3">
                      <p className="text-gray-700 mb-2">{reply.content}</p>
                      <div className="text-xs text-gray-500">
                        by {reply.user_id?.username || 'Unknown'} • {new Date(reply.created_at).toLocaleDateString()}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Reply Form */}
              {token && (
                <div className="mt-4">
                  {replyingTo === discussion._id ? (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={replyContent}
                        onChange={(e) => setReplyContent(e.target.value)}
                        placeholder="Write a reply..."
                        className="flex-1 border rounded-lg px-3 py-2 text-sm"
                        onKeyPress={(e) => {
                          if (e.key === 'Enter') handleReply(discussion._id);
                        }}
                      />
                      <button
                        onClick={() => handleReply(discussion._id)}
                        disabled={replyMutation.isPending}
                        className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 text-sm disabled:opacity-50"
                      >
                        Reply
                      </button>
                      <button
                        onClick={() => {
                          setReplyingTo(null);
                          setReplyContent('');
                        }}
                        className="border px-4 py-2 rounded-lg hover:bg-gray-50 text-sm"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setReplyingTo(discussion._id)}
                      className="text-blue-600 hover:text-blue-700 text-sm flex items-center gap-1"
                    >
                      <Reply className="h-4 w-4" />
                      Reply
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white border rounded-lg p-12 text-center">
          <MessageSquare className="h-12 w-12 mx-auto text-gray-400 mb-3" />
          <p className="text-gray-500">No discussions yet. Be the first to start one!</p>
        </div>
      )}
    </div>
  );
}
