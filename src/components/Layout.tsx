import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { useState } from 'react';

interface LayoutProps {
  children: React.ReactNode;
}

export const Layout = ({ children }: LayoutProps) => {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isRecruiter = user?.role === 'recruiter';

  const recruiterNavItems = [
    { path: '/dashboard/recruiter', label: 'Dashboard', icon: '📊' },
    { path: '/assessments/create', label: 'Create Assessment', icon: '➕' },
    { path: '/jobs/create', label: 'Create Job', icon: '💼' },
    { path: '/profile', label: 'Profile', icon: '👤' },
  ];

  const candidateNavItems = [
    { path: '/dashboard/candidate', label: 'Dashboard', icon: '📊' },
    { path: '/profile', label: 'Profile', icon: '👤' },
  ];

  const navItems = isRecruiter ? recruiterNavItems : candidateNavItems;

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="min-h-screen bg-white">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-900/20 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 z-50 h-full w-72 bg-white/80 backdrop-blur-xl border-r border-slate-100 transform transition-transform duration-300 ease-in-out lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
      >
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="p-8 border-b border-slate-50">
            <Link to="/dashboard" className="flex items-center space-x-4 group">
              <div className="w-10 h-10 bg-gradient-futuristic rounded-xl flex items-center justify-center text-white font-display font-bold text-xl shadow-lg shadow-primary-500/30 group-hover:scale-105 transition-transform">
                H
              </div>
              <div>
                <h1 className="text-xl font-display font-bold text-slate-900 tracking-tight">Hyre</h1>
                <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Assessment AI</p>
              </div>
            </Link>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-6 space-y-2 overflow-y-auto custom-scrollbar">
            {navItems.map((item) => {
              const active = isActive(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center space-x-3 px-4 py-3.5 rounded-xl transition-all duration-300 group ${active
                      ? 'bg-primary-50 text-primary-600 shadow-sm'
                      : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                >
                  <span className={`text-xl transition-transform duration-300 ${active ? 'scale-110' : 'group-hover:scale-110'}`}>
                    {item.icon}
                  </span>
                  <span className={`font-medium ${active ? 'font-semibold' : ''}`}>{item.label}</span>
                  {active && (
                    <div className="ml-auto w-1.5 h-1.5 rounded-full bg-primary-500 shadow-[0_0_8px_rgba(99,102,241,0.6)]" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* User Info & Logout */}
          <div className="p-6 border-t border-slate-50 bg-slate-50/50">
            <div className="flex items-center space-x-3 mb-4 p-3 rounded-xl bg-white border border-slate-100 shadow-sm">
              <div className="w-10 h-10 bg-gradient-to-br from-primary-100 to-primary-200 rounded-full flex items-center justify-center text-primary-700 font-bold border border-white shadow-inner">
                {user?.name?.charAt(0).toUpperCase() || 'U'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-slate-900 truncate">{user?.name}</p>
                <p className="text-xs text-slate-500 capitalize font-medium">{user?.role}</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center space-x-2 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:text-danger-600 hover:bg-danger-50 rounded-xl transition-all duration-200 group"
            >
              <span className="group-hover:-translate-x-1 transition-transform">🚪</span>
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="lg:pl-72 transition-all duration-300">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-xl border-b border-slate-100/50">
          <div className="px-4 sm:px-6 lg:px-10">
            <div className="flex items-center justify-between h-20">
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="lg:hidden p-2 -ml-2 rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>

              <div className="flex items-center ml-auto space-x-6">
                <div className="hidden sm:flex items-center px-3 py-1.5 rounded-full bg-success-50/50 border border-success-100">
                  <span className="relative flex h-2 w-2 mr-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-success-500"></span>
                  </span>
                  <span className="text-xs font-semibold text-success-700 uppercase tracking-wide">System Online</span>
                </div>

                <div className="h-8 w-px bg-slate-200 mx-2"></div>

                <Link
                  to="/profile"
                  className="flex items-center space-x-3 group"
                >
                  <div className="text-right hidden sm:block">
                    <p className="text-sm font-bold text-slate-900 leading-none mb-1 group-hover:text-primary-600 transition-colors">{user?.name}</p>
                    <p className="text-xs text-slate-400 font-medium">View Profile</p>
                  </div>
                  <div className="w-10 h-10 bg-gradient-to-br from-slate-100 to-slate-200 rounded-full flex items-center justify-center text-slate-600 font-bold border-2 border-white shadow-sm group-hover:border-primary-100 transition-all">
                    {user?.name?.charAt(0).toUpperCase() || 'U'}
                  </div>
                </Link>
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="p-4 sm:p-6 lg:p-10 animate-fade-in max-w-7xl mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
