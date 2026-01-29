'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { useAuthStore } from '@/store/authStore';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:3001/api';

export default function AdminDashboard() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, token } = useAuthStore();
  const [activeTab, setActiveTab] = useState<'overview' | 'problems' | 'scraper' | 'users'>('overview');
  
  // Redirect if not admin
  if (user && user.role !== 'admin') {
    router.push('/dashboard');
    return null;
  }
  
  if (!token) {
    router.push('/login');
    return null;
  }
  
  const headers = {
    Authorization: `Bearer ${token}`
  };
  
  // Fetch admin stats
  const { data: statsData } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: async () => {
      const { data } = await axios.get(`${API_BASE}/admin/stats`, { headers });
      return data.data;
    }
  });
  
  // Fetch scraper status
  const { data: scraperStatus } = useQuery({
    queryKey: ['scraper-status'],
    queryFn: async () => {
      const { data } = await axios.get(`${API_BASE}/admin/scraper/status`, { headers });
      return data.data;
    }
  });
  
  // Fetch users
  const { data: usersData } = useQuery({
    queryKey: ['admin-users'],
    queryFn: async () => {
      const { data } = await axios.get(`${API_BASE}/admin/users?limit=100`, { headers });
      return data.data;
    },
    enabled: activeTab === 'users'
  });
  
  // Scrape mutation
  const [scrapeCount, setScrapeCount] = useState(10);
  const scrapeMutation = useMutation({
    mutationFn: async (count: number) => {
      const { data } = await axios.post(
        `${API_BASE}/admin/scrape`,
        { count },
        { headers }
      );
      return data;
    },
    onSuccess: (data) => {
      alert(`Successfully scraped ${data.data.succeeded} problems!`);
      queryClient.invalidateQueries({ queryKey: ['scraper-status'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
    },
    onError: (error: any) => {
      alert(`Scrape failed: ${error.response?.data?.message || error.message}`);
    }
  });
  
  // Update user role mutation
  const updateRoleMutation = useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: string }) => {
      const { data } = await axios.put(
        `${API_BASE}/admin/users/${userId}/role`,
        { role },
        { headers }
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      alert('User role updated successfully');
    }
  });
  
  // Delete user mutation
  const deleteUserMutation = useMutation({
    mutationFn: async (userId: string) => {
      const { data } = await axios.delete(
        `${API_BASE}/admin/users/${userId}`,
        { headers }
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      alert('User deleted successfully');
    }
  });

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="mt-2 text-gray-600">Manage problems, users, and scrape content</p>
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200 mb-6">
          <nav className="-mb-px flex space-x-8">
            {['overview', 'problems', 'scraper', 'users'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab as any)}
                className={`${
                  activeTab === tab
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm capitalize`}
              >
                {tab}
              </button>
            ))}
          </nav>
        </div>

        {/* Overview Tab */}
        {activeTab === 'overview' && statsData && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-sm font-medium text-gray-500">Total Users</h3>
              <p className="mt-2 text-3xl font-bold text-gray-900">{statsData.users.total}</p>
              <p className="mt-2 text-sm text-gray-600">+{statsData.users.new_this_week} this week</p>
            </div>
            
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-sm font-medium text-gray-500">Total Problems</h3>
              <p className="mt-2 text-3xl font-bold text-gray-900">{statsData.problems.total}</p>
              <div className="mt-2 text-sm text-gray-600">
                <span className="text-green-600">{statsData.problems.by_difficulty.easy} Easy</span>
                {' · '}
                <span className="text-yellow-600">{statsData.problems.by_difficulty.medium} Med</span>
                {' · '}
                <span className="text-red-600">{statsData.problems.by_difficulty.hard} Hard</span>
              </div>
            </div>
            
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-sm font-medium text-gray-500">Total Submissions</h3>
              <p className="mt-2 text-3xl font-bold text-gray-900">{statsData.submissions.total}</p>
            </div>
          </div>
        )}

        {/* Scraper Tab */}
        {activeTab === 'scraper' && scraperStatus && (
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold mb-4">Scraper Status</h2>
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div>
                  <p className="text-sm text-gray-600">Total Problems</p>
                  <p className="text-2xl font-bold">{scraperStatus.total_problems}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Scraped</p>
                  <p className="text-2xl font-bold text-blue-600">{scraperStatus.scraped_problems}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Manual</p>
                  <p className="text-2xl font-bold text-green-600">{scraperStatus.manual_problems}</p>
                </div>
              </div>
              
              <div className="border-t pt-4">
                <h3 className="font-medium mb-3">Scrape LeetCode Problems</h3>
                <div className="flex items-center space-x-4">
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={scrapeCount}
                    onChange={(e) => setScrapeCount(parseInt(e.target.value))}
                    className="border rounded px-3 py-2 w-24"
                  />
                  <button
                    onClick={() => scrapeMutation.mutate(scrapeCount)}
                    disabled={scrapeMutation.isPending}
                    className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700 disabled:opacity-50"
                  >
                    {scrapeMutation.isPending ? 'Scraping...' : 'Start Scrape'}
                  </button>
                </div>
                <p className="text-sm text-gray-500 mt-2">
                  This will scrape {scrapeCount} problems from LeetCode (rate limited to 1 request/sec)
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Problems Tab */}
        {activeTab === 'problems' && (
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold">Problem Management</h2>
              <div className="flex gap-3">
                <button
                  onClick={() => router.push('/admin/scraper')}
                  className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
                >
                  🔄 Scraper & Tests
                </button>
                <button
                  onClick={() => router.push('/admin/problems/new')}
                  className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
                >
                  + Add Problem
                </button>
              </div>
            </div>
            <div className="space-y-3">
              <p className="text-gray-600">
                Use the <strong>Scraper & Tests</strong> page to import problems from LeetCode and automatically generate test cases, or click "Add Problem" to create problems manually.
              </p>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h3 className="font-medium text-blue-900 mb-2">🚀 New Features:</h3>
                <ul className="list-disc list-inside text-sm text-blue-800 space-y-1">
                  <li><strong>Automatic Test Generation:</strong> AI-powered test cases for every problem</li>
                  <li><strong>Visible & Hidden Tests:</strong> LeetCode-style test case system (3 visible, 10+ hidden)</li>
                  <li><strong>Test Categories:</strong> Edge cases, trap cases, stress tests, and more</li>
                  <li><strong>Test Management:</strong> View, edit, and regenerate test cases anytime</li>
                  <li><strong>Run Code:</strong> Users can test against visible cases before submitting</li>
                </ul>
              </div>
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 mt-3">
                <h3 className="font-medium text-green-900 mb-2">📋 Quick Actions:</h3>
                <div className="flex gap-3">
                  <button
                    onClick={() => router.push('/admin/scraper')}
                    className="text-sm bg-white border-2 border-green-600 text-green-700 px-4 py-2 rounded hover:bg-green-50 font-medium"
                  >
                    View Scraper Dashboard
                  </button>
                  <button
                    onClick={() => router.push('/problems')}
                    className="text-sm bg-white border-2 border-blue-600 text-blue-700 px-4 py-2 rounded hover:bg-blue-50 font-medium"
                  >
                    Browse All Problems
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Users Tab */}
        {activeTab === 'users' && usersData && (
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Username</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Role</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Solved</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {usersData.users.map((user: any) => (
                  <tr key={user._id}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="font-medium text-gray-900">{user.username}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {user.email}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs rounded ${
                        user.role === 'admin' 
                          ? 'bg-purple-100 text-purple-800' 
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {user.role}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {user.stats?.problems_solved || 0}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm space-x-2">
                      <select
                        value={user.role}
                        onChange={(e) => updateRoleMutation.mutate({ userId: user._id, role: e.target.value })}
                        className="border rounded px-2 py-1"
                      >
                        <option value="user">User</option>
                        <option value="admin">Admin</option>
                      </select>
                      <button
                        onClick={() => {
                          if (confirm(`Delete user ${user.username}?`)) {
                            deleteUserMutation.mutate(user._id);
                          }
                        }}
                        className="text-red-600 hover:text-red-800"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
