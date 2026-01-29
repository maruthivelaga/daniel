export function ProblemCardSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="bg-slate-200 h-6 w-3/4 rounded mb-2"></div>
      <div className="bg-slate-200 h-4 w-1/4 rounded"></div>
    </div>
  );
}

export function ProblemTableSkeleton() {
  return (
    <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
      <table className="w-full">
        <thead className="border-b bg-slate-50">
          <tr>
            <th className="text-left py-3 px-4 font-semibold">Title</th>
            <th className="text-left py-3 px-4 font-semibold">Difficulty</th>
            <th className="text-left py-3 px-4 font-semibold">Acceptance</th>
            <th className="text-left py-3 px-4 font-semibold">Tags</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {[...Array(10)].map((_, i) => (
            <tr key={i} className="animate-pulse">
              <td className="py-3 px-4">
                <div className="bg-slate-200 h-5 w-48 rounded"></div>
              </td>
              <td className="py-3 px-4">
                <div className="bg-slate-200 h-5 w-16 rounded"></div>
              </td>
              <td className="py-3 px-4">
                <div className="bg-slate-200 h-5 w-12 rounded"></div>
              </td>
              <td className="py-3 px-4">
                <div className="flex gap-2">
                  <div className="bg-slate-200 h-5 w-16 rounded-full"></div>
                  <div className="bg-slate-200 h-5 w-16 rounded-full"></div>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function DashboardCardSkeleton() {
  return (
    <div className="bg-white rounded-lg shadow-sm border p-6 animate-pulse">
      <div className="flex items-center justify-between mb-4">
        <div className="bg-slate-200 w-12 h-12 rounded-lg"></div>
        <div className="bg-slate-200 h-8 w-16 rounded"></div>
      </div>
      <div className="bg-slate-200 h-6 w-24 rounded mb-2"></div>
      <div className="bg-slate-200 h-4 w-32 rounded"></div>
    </div>
  );
}

export function SubmissionTableSkeleton() {
  return (
    <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
      <table className="w-full">
        <thead className="border-b bg-slate-50">
          <tr>
            <th className="text-left py-4 px-6 font-semibold">Time</th>
            <th className="text-left py-4 px-6 font-semibold">Problem</th>
            <th className="text-left py-4 px-6 font-semibold">Language</th>
            <th className="text-left py-4 px-6 font-semibold">Verdict</th>
            <th className="text-left py-4 px-6 font-semibold">Runtime</th>
            <th className="text-left py-4 px-6 font-semibold">Details</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {[...Array(10)].map((_, i) => (
            <tr key={i} className="animate-pulse">
              <td className="py-4 px-6">
                <div className="bg-slate-200 h-5 w-32 rounded"></div>
              </td>
              <td className="py-4 px-6">
                <div className="bg-slate-200 h-5 w-40 rounded"></div>
              </td>
              <td className="py-4 px-6">
                <div className="bg-slate-200 h-5 w-20 rounded"></div>
              </td>
              <td className="py-4 px-6">
                <div className="bg-slate-200 h-6 w-12 rounded"></div>
              </td>
              <td className="py-4 px-6">
                <div className="bg-slate-200 h-5 w-16 rounded"></div>
              </td>
              <td className="py-4 px-6">
                <div className="bg-slate-200 h-5 w-16 rounded"></div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
