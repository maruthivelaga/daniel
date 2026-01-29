'use client';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { useAuthStore } from '@/store/authStore';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:3001/api';

export default function NewProblemPage() {
  const router = useRouter();
  const { token, user } = useAuthStore();
  const [formData, setFormData] = useState({
    problem_id: '',
    title: '',
    difficulty: 'medium',
    description_text: '',
    description_html: '',
    examples: [{ input: '', output: '', explanation: '' }],
    constraints: '',
    tags: '',
    hints: [''],
    solution_approach: '',
    solution_time_complexity: '',
    solution_space_complexity: '',
    solution_code_python: '',
    solution_code_java: '',
    solution_code_cpp: ''
  });

  // Redirect if not admin
  if (user && user.role !== 'admin') {
    router.push('/dashboard');
    return null;
  }

  const createProblemMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await axios.post(
        `${API_BASE}/admin/problems`,
        data,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      return response.data;
    },
    onSuccess: () => {
      alert('Problem created successfully!');
      router.push('/admin');
    },
    onError: (error: any) => {
      alert(`Failed to create problem: ${error.response?.data?.message || error.message}`);
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Transform form data to API format
    const problemData = {
      problem_id: formData.problem_id.toLowerCase().replace(/\s+/g, '-'),
      title: formData.title,
      difficulty: formData.difficulty,
      description: {
        text: formData.description_text,
        html: formData.description_html || `<p>${formData.description_text}</p>`,
        examples: formData.examples.filter(ex => ex.input && ex.output)
      },
      tags: formData.tags.split(',').map(t => t.trim()).filter(Boolean),
      hints: formData.hints.filter(h => h.trim()),
      solution: {
        approach: formData.solution_approach,
        complexity: {
          time: formData.solution_time_complexity,
          space: formData.solution_space_complexity
        },
        code: {
          python: formData.solution_code_python,
          java: formData.solution_code_java,
          cpp: formData.solution_code_cpp
        }
      },
      metadata: {
        type: 'array', // Default, can be changed
        constraints: formData.constraints ? JSON.parse(formData.constraints) : {}
      }
    };

    createProblemMutation.mutate(problemData);
  };

  const addExample = () => {
    setFormData({
      ...formData,
      examples: [...formData.examples, { input: '', output: '', explanation: '' }]
    });
  };

  const removeExample = (index: number) => {
    setFormData({
      ...formData,
      examples: formData.examples.filter((_, i) => i !== index)
    });
  };

  const updateExample = (index: number, field: string, value: string) => {
    const newExamples = [...formData.examples];
    newExamples[index] = { ...newExamples[index], [field]: value };
    setFormData({ ...formData, examples: newExamples });
  };

  const addHint = () => {
    setFormData({ ...formData, hints: [...formData.hints, ''] });
  };

  const removeHint = (index: number) => {
    setFormData({ ...formData, hints: formData.hints.filter((_, i) => i !== index) });
  };

  const updateHint = (index: number, value: string) => {
    const newHints = [...formData.hints];
    newHints[index] = value;
    setFormData({ ...formData, hints: newHints });
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Create New Problem</h1>
          <p className="text-gray-600 mt-2">Add a new problem manually to the platform</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow p-6 space-y-6">
          {/* Basic Info */}
          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Problem ID (slug)
              </label>
              <input
                type="text"
                required
                value={formData.problem_id}
                onChange={(e) => setFormData({ ...formData, problem_id: e.target.value })}
                placeholder="two-sum"
                className="w-full border border-gray-300 rounded-lg px-4 py-2"
              />
              <p className="text-xs text-gray-500 mt-1">Lowercase, use hyphens</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Title
              </label>
              <input
                type="text"
                required
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="Two Sum"
                className="w-full border border-gray-300 rounded-lg px-4 py-2"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Difficulty
            </label>
            <select
              value={formData.difficulty}
              onChange={(e) => setFormData({ ...formData, difficulty: e.target.value })}
              className="border border-gray-300 rounded-lg px-4 py-2"
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Description (Text)
            </label>
            <textarea
              required
              value={formData.description_text}
              onChange={(e) => setFormData({ ...formData, description_text: e.target.value })}
              rows={6}
              placeholder="Given an array of integers nums and an integer target..."
              className="w-full border border-gray-300 rounded-lg px-4 py-2"
            />
          </div>

          {/* Examples */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="block text-sm font-medium text-gray-700">Examples</label>
              <button
                type="button"
                onClick={addExample}
                className="text-blue-600 hover:text-blue-800 text-sm"
              >
                + Add Example
              </button>
            </div>
            {formData.examples.map((example, index) => (
              <div key={index} className="border rounded-lg p-4 mb-3">
                <div className="flex justify-between items-center mb-2">
                  <span className="font-medium text-sm">Example {index + 1}</span>
                  {formData.examples.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeExample(index)}
                      className="text-red-600 text-sm"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <div className="space-y-2">
                  <input
                    type="text"
                    value={example.input}
                    onChange={(e) => updateExample(index, 'input', e.target.value)}
                    placeholder="Input: nums = [2,7,11,15], target = 9"
                    className="w-full border rounded px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    value={example.output}
                    onChange={(e) => updateExample(index, 'output', e.target.value)}
                    placeholder="Output: [0,1]"
                    className="w-full border rounded px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    value={example.explanation}
                    onChange={(e) => updateExample(index, 'explanation', e.target.value)}
                    placeholder="Explanation: Because nums[0] + nums[1] == 9"
                    className="w-full border rounded px-3 py-2 text-sm"
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Tags */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Tags (comma-separated)
            </label>
            <input
              type="text"
              value={formData.tags}
              onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
              placeholder="array, hash-table, two-pointers"
              className="w-full border border-gray-300 rounded-lg px-4 py-2"
            />
          </div>

          {/* Hints */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="block text-sm font-medium text-gray-700">Hints</label>
              <button
                type="button"
                onClick={addHint}
                className="text-blue-600 hover:text-blue-800 text-sm"
              >
                + Add Hint
              </button>
            </div>
            {formData.hints.map((hint, index) => (
              <div key={index} className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={hint}
                  onChange={(e) => updateHint(index, e.target.value)}
                  placeholder={`Hint ${index + 1}`}
                  className="flex-1 border border-gray-300 rounded-lg px-4 py-2"
                />
                {formData.hints.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeHint(index)}
                    className="text-red-600 px-3"
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Solution */}
          <div className="border-t pt-6">
            <h3 className="text-lg font-semibold mb-4">Solution (Optional)</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Approach
                </label>
                <textarea
                  value={formData.solution_approach}
                  onChange={(e) => setFormData({ ...formData, solution_approach: e.target.value })}
                  rows={4}
                  placeholder="Use a hash map to store numbers we've seen..."
                  className="w-full border border-gray-300 rounded-lg px-4 py-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Time Complexity
                  </label>
                  <input
                    type="text"
                    value={formData.solution_time_complexity}
                    onChange={(e) => setFormData({ ...formData, solution_time_complexity: e.target.value })}
                    placeholder="O(n)"
                    className="w-full border border-gray-300 rounded-lg px-4 py-2"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Space Complexity
                  </label>
                  <input
                    type="text"
                    value={formData.solution_space_complexity}
                    onChange={(e) => setFormData({ ...formData, solution_space_complexity: e.target.value })}
                    placeholder="O(n)"
                    className="w-full border border-gray-300 rounded-lg px-4 py-2"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Python Solution
                </label>
                <textarea
                  value={formData.solution_code_python}
                  onChange={(e) => setFormData({ ...formData, solution_code_python: e.target.value })}
                  rows={6}
                  placeholder="def two_sum(nums, target):&#10;    seen = {}&#10;    ..."
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 font-mono text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Java Solution
                </label>
                <textarea
                  value={formData.solution_code_java}
                  onChange={(e) => setFormData({ ...formData, solution_code_java: e.target.value })}
                  rows={6}
                  placeholder="public int[] twoSum(int[] nums, int target) { ... }"
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 font-mono text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  C++ Solution
                </label>
                <textarea
                  value={formData.solution_code_cpp}
                  onChange={(e) => setFormData({ ...formData, solution_code_cpp: e.target.value })}
                  rows={6}
                  placeholder="vector<int> twoSum(vector<int>& nums, int target) { ... }"
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 font-mono text-sm"
                />
              </div>
            </div>
          </div>

          {/* Submit */}
          <div className="flex gap-4 pt-6 border-t">
            <button
              type="submit"
              disabled={createProblemMutation.isPending}
              className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 disabled:opacity-50 font-medium"
            >
              {createProblemMutation.isPending ? 'Creating...' : 'Create Problem'}
            </button>
            <button
              type="button"
              onClick={() => router.push('/admin')}
              className="bg-gray-200 text-gray-700 px-6 py-3 rounded-lg hover:bg-gray-300 font-medium"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
