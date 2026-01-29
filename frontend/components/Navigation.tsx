'use client';

import Link from 'next/link';
import { useAuthStore } from '@/store/authStore';
import { Code2, LogOut, User } from 'lucide-react';

export function Navigation() {
  const { isAuthenticated, user, logout } = useAuthStore();

  return (
    <nav className="border-b bg-white shadow-sm">
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2">
            <Code2 className="h-8 w-8 text-blue-600" />
            <span className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              CodeMaster
            </span>
          </Link>

          {/* Navigation Links */}
          <div className="flex items-center gap-6">
            <Link
              href="/problems"
              className="text-slate-700 hover:text-blue-600 font-medium transition-colors"
            >
              Problems
            </Link>
            
            <Link
              href="/contests"
              className="text-slate-700 hover:text-blue-600 font-medium transition-colors"
            >
              Contests
            </Link>
            
            <Link
              href="/leaderboard"
              className="text-slate-700 hover:text-blue-600 font-medium transition-colors"
            >
              Leaderboard
            </Link>
            
            {isAuthenticated ? (
              <>
                <Link
                  href="/dashboard"
                  className="text-slate-700 hover:text-blue-600 font-medium transition-colors"
                >
                  Dashboard
                </Link>
                
                <Link
                  href="/bookmarks"
                  className="text-slate-700 hover:text-blue-600 font-medium transition-colors"
                >
                  Bookmarks
                </Link>
                
                <Link
                  href="/submissions"
                  className="text-slate-700 hover:text-blue-600 font-medium transition-colors"
                >
                  Submissions
                </Link>
                
                <Link
                  href="/settings"
                  className="text-slate-700 hover:text-blue-600 font-medium transition-colors"
                >
                  Settings
                </Link>
                
                {user?.role === 'admin' && (
                  <Link
                    href="/admin"
                    className="text-purple-700 hover:text-purple-600 font-medium transition-colors"
                  >
                    Admin
                  </Link>
                )}
                
                <div className="flex items-center gap-4 ml-4 border-l pl-4">
                  <Link
                    href="/profile"
                    className="flex items-center gap-2 text-slate-700 hover:text-blue-600 transition-colors"
                  >
                    <User className="h-5 w-5" />
                    <span className="font-medium">{user?.username}</span>
                  </Link>
                  
                  <button
                    onClick={logout}
                    className="flex items-center gap-2 text-slate-700 hover:text-red-600 transition-colors"
                  >
                    <LogOut className="h-5 w-5" />
                    <span>Logout</span>
                  </button>
                </div>
              </>
            ) : (
              <div className="flex items-center gap-4">
                <Link
                  href="/login"
                  className="text-slate-700 hover:text-blue-600 font-medium transition-colors"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 font-medium transition-colors"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
