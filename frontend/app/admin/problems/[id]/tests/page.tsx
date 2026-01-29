'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { ArrowLeft, RefreshCw, Plus, Trash2, Eye, EyeOff, Save, PieChart } from 'lucide-react';
import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

export default function ProblemTestsPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const problemId = params.id as string;

  const [editingTest, setEditingTest] = useState<any>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTest, setNewTest] = useState({
    input: '',
    output: '',
    explanation: '',
    category: 'edge',
    visibility: 'hidden'
  });

  // Fetch problem with test cases
  const { data: problem, isLoading } = useQuery({
    queryKey: ['admin-problem-tests', problemId],
    queryFn: async () => {
      const token = localStorage.getItem('auth_token');
      const response = await axios.get(`${API_URL}/problems/${problemId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    }
  });

  // Generate tests mutation
  const generateTestsMutation = useMutation({
    mutationFn: async (regenerate: boolean) => {
      const token = localStorage.getItem('auth_token');
      const response = await axios.post(
        `${API_URL}/scraper/generate-tests/${problemId}`,
        { regenerate },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-problem-tests', problemId] });
      alert('Test cases generated successfully!');
    }
  });

  // Delete test mutation
  const deleteTestMutation = useMutation({
    mutationFn: async ({ testId, visibility }: { testId: string; visibility: 'visible' | 'hidden' }) => {
      const token = localStorage.getItem('auth_token');
      const response = await axios.delete(
        `${API_URL}/admin/problems/${problemId}/tests/${testId}?visibility=${visibility}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-problem-tests', problemId] });
    }
  });

  if (isLoading) {
    return (
      <div className="text-center py-12">
        <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-blue-600 border-r-transparent"></div>
        <p className="mt-4 text-slate-600">Loading test cases...</p>
      </div>
    );
  }

  if (!problem) {
    return (
      <div className="text-center py-12">
        <p className="text-red-600">Problem not found</p>
      </div>
    );
  }

  const visibleTests = problem.test_cases?.visible || [];
  const hiddenTests = problem.test_cases?.hidden || [];
  const totalTests = visibleTests.length + hiddenTests.length;

  // Calculate category distribution
  const categoryStats = {
    sanity: 0,
    edge: 0,
    trap: 0,
    stress: 0,
    performance: 0
  };

  [...visibleTests, ...hiddenTests].forEach((test: any) => {
    if (categoryStats.hasOwnProperty(test.category)) {
      categoryStats[test.category as keyof typeof categoryStats]++;
    }
  });

  const formatTestData = (data: any): string => {
    if (typeof data === 'object') {
      return JSON.stringify(data, null, 2);
    }
    return String(data);
  };

  const handleDeleteTest = (testId: string, visibility: 'visible' | 'hidden') => {
    if (confirm(`Are you sure you want to delete this ${visibility} test case?`)) {
      deleteTestMutation.mutate({ testId, visibility });
    }
  };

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
            <h1 className="text-2xl font-bold text-slate-900">Test Case Management</h1>
            <p className="text-slate-600 mt-1">{problem.title}</p>
          </div>
        </div>

        <button
          onClick={() => generateTestsMutation.mutate(visibleTests.length > 0 || hiddenTests.length > 0)}
          disabled={generateTestsMutation.isPending}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${generateTestsMutation.isPending ? 'animate-spin' : ''}`} />
          {visibleTests.length === 0 && hiddenTests.length === 0 ? 'Generate Tests' : 'Regenerate Tests'}
        </button>
      </div>

      {/* Statistics Cards */}
      <div className="grid md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow-sm border p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Total Tests</p>
              <p className="text-3xl font-bold text-slate-900">{totalTests}</p>
            </div>
            <PieChart className="w-8 h-8 text-blue-600" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Visible</p>
              <p className="text-3xl font-bold text-green-600">{visibleTests.length}</p>
            </div>
            <Eye className="w-8 h-8 text-green-600" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Hidden</p>
              <p className="text-3xl font-bold text-orange-600">{hiddenTests.length}</p>
            </div>
            <EyeOff className="w-8 h-8 text-orange-600" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Coverage</p>
              <p className="text-3xl font-bold text-purple-600">
                {totalTests > 0 ? Math.round((hiddenTests.length / totalTests) * 100) : 0}%
              </p>
            </div>
            <div className="text-xs text-slate-500">Hidden</div>
          </div>
        </div>
      </div>

      {/* Category Distribution */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <h2 className="text-lg font-semibold mb-4">Category Distribution</h2>
        <div className="grid md:grid-cols-5 gap-4">
          {Object.entries(categoryStats).map(([category, count]) => (
            <div key={category} className="text-center p-4 bg-slate-50 rounded-lg">
              <p className="text-sm text-slate-600 capitalize mb-1">{category}</p>
              <p className="text-2xl font-bold text-blue-600">{count}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Visible Test Cases */}
      <div className="bg-white rounded-lg shadow-sm border">
        <div className="px-6 py-4 border-b bg-green-50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Eye className="w-5 h-5 text-green-600" />
              <h2 className="text-lg font-semibold text-green-900">Visible Test Cases</h2>
              <span className="text-sm text-green-700 bg-green-100 px-2 py-1 rounded-full">
                {visibleTests.length} tests
              </span>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-4">
          {visibleTests.length === 0 ? (
            <p className="text-center text-slate-500 py-8">No visible test cases yet</p>
          ) : (
            visibleTests.map((test: any, index: number) => (
              <div key={test.id || index} className="border border-green-200 rounded-lg p-4 bg-green-50/50">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-green-900">Test #{index + 1}</span>
                    <span className="text-xs bg-green-200 text-green-800 px-2 py-1 rounded-full">
                      {test.category}
                    </span>
                    {test.id && (
                      <span className="text-xs text-slate-500 font-mono">{test.id}</span>
                    )}
                  </div>
                  <button
                    onClick={() => handleDeleteTest(test.id, 'visible')}
                    className="text-red-600 hover:bg-red-50 p-2 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-700 mb-2">Input</h4>
                    <pre className="bg-white border border-slate-200 rounded p-3 text-xs overflow-x-auto">
                      <code>{formatTestData(test.input)}</code>
                    </pre>
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-slate-700 mb-2">Output</h4>
                    <pre className="bg-white border border-slate-200 rounded p-3 text-xs overflow-x-auto">
                      <code>{formatTestData(test.output)}</code>
                    </pre>
                  </div>
                </div>

                {test.explanation && (
                  <div className="mt-3">
                    <h4 className="text-sm font-semibold text-slate-700 mb-1">Explanation</h4>
                    <p className="text-sm text-slate-600">{test.explanation}</p>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Hidden Test Cases */}
      <div className="bg-white rounded-lg shadow-sm border">
        <div className="px-6 py-4 border-b bg-orange-50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <EyeOff className="w-5 h-5 text-orange-600" />
              <h2 className="text-lg font-semibold text-orange-900">Hidden Test Cases</h2>
              <span className="text-sm text-orange-700 bg-orange-100 px-2 py-1 rounded-full">
                {hiddenTests.length} tests
              </span>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-4">
          {hiddenTests.length === 0 ? (
            <p className="text-center text-slate-500 py-8">No hidden test cases yet</p>
          ) : (
            hiddenTests.map((test: any, index: number) => (
              <div key={test.id || index} className="border border-orange-200 rounded-lg p-4 bg-orange-50/50">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-orange-900">Test #{index + 1}</span>
                    <span className="text-xs bg-orange-200 text-orange-800 px-2 py-1 rounded-full">
                      {test.category}
                    </span>
                    {test.id && (
                      <span className="text-xs text-slate-500 font-mono">{test.id}</span>
                    )}
                  </div>
                  <button
                    onClick={() => handleDeleteTest(test.id, 'hidden')}
                    className="text-red-600 hover:bg-red-50 p-2 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-700 mb-2">Input</h4>
                    <pre className="bg-white border border-slate-200 rounded p-3 text-xs overflow-x-auto">
                      <code>{formatTestData(test.input)}</code>
                    </pre>
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-slate-700 mb-2">Output</h4>
                    <pre className="bg-white border border-slate-200 rounded p-3 text-xs overflow-x-auto">
                      <code>{formatTestData(test.output)}</code>
                    </pre>
                  </div>
                </div>

                {test.explanation && (
                  <div className="mt-3">
                    <h4 className="text-sm font-semibold text-slate-700 mb-1">Explanation</h4>
                    <p className="text-sm text-slate-600">{test.explanation}</p>
                  </div>
                )}

                {test.breaks && test.breaks.length > 0 && (
                  <div className="mt-3">
                    <h4 className="text-sm font-semibold text-slate-700 mb-1">Catches</h4>
                    <ul className="text-sm text-slate-600 list-disc list-inside">
                      {test.breaks.map((b: string, i: number) => (
                        <li key={i}>{b}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Generation Info */}
      {problem.test_cases?.generation_strategy && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h3 className="font-semibold text-blue-900 mb-2">Generation Info</h3>
          <div className="text-sm text-blue-800 space-y-1">
            <p>Method: <span className="font-mono">{problem.test_cases.generation_strategy.method}</span></p>
            {problem.test_cases.generation_strategy.generated_at && (
              <p>Generated: {new Date(problem.test_cases.generation_strategy.generated_at).toLocaleString()}</p>
            )}
            {problem.test_cases.generation_strategy.rules_applied && (
              <p>Rules: {problem.test_cases.generation_strategy.rules_applied.join(', ')}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
