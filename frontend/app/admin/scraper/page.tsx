'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { ArrowLeft, RefreshCw, Play, CheckCircle2, XCircle, AlertCircle, Loader2, FileText, TestTube2 } from 'lucide-react';
import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

export default function ScraperDashboard() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [scrapeCount, setScrapeCount] = useState(5);
  const [problemSlugs, setProblemSlugs] = useState('');

  // Fetch scraper status
  const { data: status, isLoading } = useQuery({
    queryKey: ['scraper-status'],
    queryFn: async () => {
      const token = localStorage.getItem('auth_token');
      const response = await axios.get(`${API_URL}/scraper/status`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data.status;
    },
    refetchInterval: 5000 // Refresh every 5 seconds
  });

  // Scrape and generate mutation
  const scrapeMutation = useMutation({
    mutationFn: async (params: { count?: number; problemSlugs?: string[]; forceRefresh?: boolean }) => {
      const token = localStorage.getItem('auth_token');
      const response = await axios.post(
        `${API_URL}/scraper/scrape-and-generate`,
        params,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['scraper-status'] });
      alert(`✅ Success!\n\nScraped: ${data.results.succeeded.length} problems\nFailed: ${data.results.failed.length} problems`);
    },
    onError: (error: any) => {
      alert(`❌ Error: ${error.response?.data?.message || error.message}`);
    }
  });

  const handleScrape = () => {
    const slugs = problemSlugs.trim() 
      ? problemSlugs.split(',').map(s => s.trim()).filter(Boolean)
      : undefined;

    scrapeMutation.mutate({
      count: slugs ? undefined : scrapeCount,
      problemSlugs: slugs,
      forceRefresh: false
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  const needsTests = status?.problems_needing_tests || 0;
  const completionRate = parseFloat(status?.completion_rate || '0%');

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.back()}
            className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Scraper & Test Generation Dashboard</h1>
            <p className="text-slate-600 mt-1">Manage problem scraping and automatic test case generation</p>
          </div>
        </div>

        <button
          onClick={() => queryClient.invalidateQueries({ queryKey: ['scraper-status'] })}
          className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
        >
          <RefreshCw className="w-5 h-5" />
        </button>
      </div>

      {/* Status Cards */}
      <div className="grid md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="flex items-center justify-between mb-2">
            <FileText className="w-8 h-8 text-blue-600" />
          </div>
          <p className="text-sm text-slate-600">Total Problems</p>
          <p className="text-3xl font-bold text-slate-900">{status?.total_problems || 0}</p>
        </div>

        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="flex items-center justify-between mb-2">
            <CheckCircle2 className="w-8 h-8 text-green-600" />
          </div>
          <p className="text-sm text-slate-600">With Tests</p>
          <p className="text-3xl font-bold text-green-600">{status?.problems_with_tests || 0}</p>
        </div>

        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="flex items-center justify-between mb-2">
            <AlertCircle className="w-8 h-8 text-orange-600" />
          </div>
          <p className="text-sm text-slate-600">Need Tests</p>
          <p className="text-3xl font-bold text-orange-600">{needsTests}</p>
        </div>

        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="flex items-center justify-between mb-2">
            <TestTube2 className="w-8 h-8 text-purple-600" />
          </div>
          <p className="text-sm text-slate-600">Completion</p>
          <p className="text-3xl font-bold text-purple-600">{status?.completion_rate || '0%'}</p>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold">Test Coverage Progress</h3>
          <span className="text-sm text-slate-600">{status?.completion_rate || '0%'}</span>
        </div>
        <div className="w-full bg-slate-200 rounded-full h-3 overflow-hidden">
          <div
            className="bg-gradient-to-r from-blue-500 to-green-500 h-full rounded-full transition-all duration-500"
            style={{ width: `${completionRate}%` }}
          />
        </div>
        <p className="text-sm text-slate-600 mt-2">
          {status?.problems_with_tests || 0} of {status?.total_problems || 0} problems have test cases
        </p>
      </div>

      {/* Test Statistics */}
      {status?.test_statistics && (
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h3 className="font-semibold mb-4">Test Statistics</h3>
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <h4 className="text-sm font-medium text-slate-700 mb-3">Visible Tests (Per Problem)</h4>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">Average:</span>
                  <span className="font-semibold">{status.test_statistics.visible?.avg?.toFixed(1) || 0}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">Range:</span>
                  <span className="font-semibold">
                    {status.test_statistics.visible?.min || 0} - {status.test_statistics.visible?.max || 0}
                  </span>
                </div>
              </div>
            </div>
            <div>
              <h4 className="text-sm font-medium text-slate-700 mb-3">Hidden Tests (Per Problem)</h4>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">Average:</span>
                  <span className="font-semibold">{status.test_statistics.hidden?.avg?.toFixed(1) || 0}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">Range:</span>
                  <span className="font-semibold">
                    {status.test_statistics.hidden?.min || 0} - {status.test_statistics.hidden?.max || 0}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Scraping Interface */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <h3 className="font-semibold mb-4">Scrape & Generate Tests</h3>
        
        <div className="space-y-4">
          {/* Option 1: Scrape by count */}
          <div className="border rounded-lg p-4">
            <h4 className="font-medium mb-3">Option 1: Scrape Multiple Problems</h4>
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Number of problems to scrape:
                </label>
                <input
                  type="number"
                  min="1"
                  max="50"
                  value={scrapeCount}
                  onChange={(e) => setScrapeCount(parseInt(e.target.value) || 1)}
                  className="w-full border border-slate-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <button
                onClick={handleScrape}
                disabled={scrapeMutation.isPending}
                className="mt-7 bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
              >
                {scrapeMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" />
                    Scrape & Generate
                  </>
                )}
              </button>
            </div>
            <p className="text-sm text-slate-500 mt-2">
              This will scrape {scrapeCount} problems from LeetCode and automatically generate test cases for each.
            </p>
          </div>

          {/* Option 2: Scrape specific problems */}
          <div className="border rounded-lg p-4">
            <h4 className="font-medium mb-3">Option 2: Scrape Specific Problems</h4>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Problem slugs (comma-separated):
                </label>
                <input
                  type="text"
                  value={problemSlugs}
                  onChange={(e) => setProblemSlugs(e.target.value)}
                  placeholder="two-sum, add-two-numbers, longest-substring"
                  className="w-full border border-slate-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <button
                onClick={handleScrape}
                disabled={scrapeMutation.isPending || !problemSlugs.trim()}
                className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50 flex items-center gap-2"
              >
                {scrapeMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" />
                    Scrape Selected
                  </>
                )}
              </button>
            </div>
            <p className="text-sm text-slate-500 mt-2">
              Example: two-sum, add-two-numbers (finds problems by their URL slugs)
            </p>
          </div>
        </div>

        {/* Warning */}
        <div className="mt-4 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <p className="text-sm text-yellow-800">
            <strong>⚠️ Note:</strong> Scraping is rate-limited to be respectful to LeetCode servers. 
            Large batches may take several minutes. Test generation happens automatically after each problem is scraped.
          </p>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg border border-blue-200 p-6">
        <h3 className="font-semibold mb-3">Quick Actions</h3>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => router.push('/problems')}
            className="bg-white border-2 border-blue-600 text-blue-700 px-4 py-2 rounded-lg hover:bg-blue-50 font-medium"
          >
            📚 View All Problems
          </button>
          <button
            onClick={() => router.push('/admin/problems/new')}
            className="bg-white border-2 border-green-600 text-green-700 px-4 py-2 rounded-lg hover:bg-green-50 font-medium"
          >
            ➕ Add Manual Problem
          </button>
          <button
            onClick={() => router.push('/admin')}
            className="bg-white border-2 border-purple-600 text-purple-700 px-4 py-2 rounded-lg hover:bg-purple-50 font-medium"
          >
            🏠 Back to Admin Dashboard
          </button>
        </div>
      </div>
    </div>
  );
}
