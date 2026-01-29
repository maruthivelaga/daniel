import Link from 'next/link';
import { ArrowRight, Code2, Zap, Target, TrendingUp } from 'lucide-react';

export default function Home() {
  return (
    <div className="max-w-6xl mx-auto">
      {/* Hero Section */}
      <section className="text-center py-20">
        <h1 className="text-6xl font-bold mb-6 bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
          Master Coding Interviews
        </h1>
        <p className="text-xl text-slate-600 mb-8 max-w-2xl mx-auto">
          Practice with AI-generated test cases, real-time code execution, and intelligent feedback.
          No mock data - everything is live and dynamic.
        </p>
        <div className="flex gap-4 justify-center">
          <Link
            href="/problems"
            className="bg-blue-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors flex items-center gap-2"
          >
            Start Practicing
            <ArrowRight className="h-5 w-5" />
          </Link>
          <Link
            href="/register"
            className="border-2 border-blue-600 text-blue-600 px-8 py-3 rounded-lg font-semibold hover:bg-blue-50 transition-colors"
          >
            Sign Up Free
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 py-16">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <div className="bg-blue-100 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
            <Code2 className="h-6 w-6 text-blue-600" />
          </div>
          <h3 className="text-lg font-semibold mb-2">Real Code Execution</h3>
          <p className="text-slate-600">
            Docker-based secure sandboxes run your code with time and memory limits
          </p>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <div className="bg-purple-100 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
            <Zap className="h-6 w-6 text-purple-600" />
          </div>
          <h3 className="text-lg font-semibold mb-2">AI-Generated Tests</h3>
          <p className="text-slate-600">
            Intelligent test cases detect edge cases, traps, and performance issues
          </p>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <div className="bg-pink-100 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
            <Target className="h-6 w-6 text-pink-600" />
          </div>
          <h3 className="text-lg font-semibold mb-2">Company Frequency</h3>
          <p className="text-slate-600">
            Practice problems asked by top tech companies in real interviews
          </p>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <div className="bg-green-100 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
            <TrendingUp className="h-6 w-6 text-green-600" />
          </div>
          <h3 className="text-lg font-semibold mb-2">Track Progress</h3>
          <p className="text-slate-600">
            Detailed analytics, streaks, and insights on your coding journey
          </p>
        </div>
      </section>

      {/* Stats */}
      <section className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl p-12 text-white text-center">
        <h2 className="text-3xl font-bold mb-4">
          Production-Grade Platform
        </h2>
        <p className="text-xl mb-8 opacity-90">
          Built with modern architecture - no mock data, all real-time execution
        </p>
        <div className="grid md:grid-cols-3 gap-8">
          <div>
            <div className="text-4xl font-bold mb-2">3</div>
            <div className="text-lg opacity-90">Languages Supported</div>
          </div>
          <div>
            <div className="text-4xl font-bold mb-2">10s</div>
            <div className="text-lg opacity-90">Max Execution Time</div>
          </div>
          <div>
            <div className="text-4xl font-bold mb-2">100%</div>
            <div className="text-lg opacity-90">Live Data</div>
          </div>
        </div>
      </section>
    </div>
  );
}
