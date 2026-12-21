import React from 'react';
import { 
  LayoutDashboard, Users, Kanban, CheckSquare, FileText, 
  GitBranch, TrendingUp,
  Building2, BarChart3, Settings as SettingsIcon, LogOut, 
  Search, Bell, ChevronDown, Filter, UserCheck, User,
  CheckCircle2, XCircle, AlertCircle, Loader2, Sparkles
} from 'lucide-react';


export function Sidebar({ activePage, setActivePage, onLogout }) {
  const navItems = [
    { id: 'ai-assistant', label: 'AI Sales Assistant', icon: Sparkles },
    { id: 'revenue-forecast', label: 'Revenue Forecasting', icon: TrendingUp },
    { id: 'workflows', label: 'Workflow Automations', icon: GitBranch },


    { id: 'dashboard', label: 'Main Dashboard', icon: LayoutDashboard },
    { id: 'leads', label: 'Leads', icon: Users },
    { id: 'pipeline', label: 'Sales Pipeline', icon: Kanban },
    { id: 'tasks', label: 'Tasks', icon: CheckSquare },
    { id: 'proposals', label: 'Proposals', icon: FileText },
    { id: 'customers', label: 'Customers', icon: Building2 },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'team', label: 'Team Management', icon: UserCheck },
    { id: 'profile', label: 'User Profile', icon: User },
    { id: 'settings', label: 'Settings', icon: SettingsIcon },
  ];


  return (
    <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col h-screen border-r border-slate-800">
      <div className="p-5 border-b border-slate-800 flex items-center space-x-3">
        <div className="bg-indigo-600 text-white p-2 rounded-lg font-bold text-xl tracking-wider">LP</div>
        <div>
          <h1 className="text-white font-bold text-lg leading-none">LeadPilot</h1>
          <span className="text-xs text-indigo-400 font-medium">Softwallet CRM SaaS</span>
        </div>
      </div>
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActivePage(item.id)}
              className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive ? 'bg-indigo-600 text-white shadow-md' : 'hover:bg-slate-800 hover:text-white text-slate-400'
              }`}
            >
              <Icon size={18} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
      <div className="p-4 border-t border-slate-800">
        <button 
          onClick={onLogout}
          className="w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-lg text-sm font-medium text-rose-400 hover:bg-rose-500/10 transition-colors"
        >
          <LogOut size={18} />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}

export function Navbar({ user, orgName }) {
  return (
    <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between z-10">
      <div className="flex items-center space-x-4 w-96">
        <div className="relative w-full">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text"
            placeholder="Search records, leads, tasks..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all"
          />
        </div>
      </div>
      <div className="flex items-center space-x-4">
        <button className="relative p-2 text-slate-600 hover:bg-slate-100 rounded-full transition-colors">
          <Bell size={20} />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-indigo-600 rounded-full"></span>
        </button>
        <div className="flex items-center space-x-3 pl-4 border-l border-slate-200">
          <div className="w-9 h-9 rounded-full bg-indigo-100 text-indigo-700 font-semibold flex items-center justify-center text-sm">
            {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
          </div>
          <div className="hidden md:block text-left">
            <div className="text-sm font-semibold text-slate-800">{user?.name || 'Sales Professional'}</div>
            <div className="text-xs text-slate-500 flex items-center space-x-1.5">
              <span>{orgName || 'Softwallet Enterprise'}</span>
              <span className="px-1.5 py-0.2 bg-indigo-50 text-indigo-700 font-bold uppercase rounded text-[10px]">{user?.role || 'ORG_ADMIN'}</span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

export function DashboardLayout({ children, activePage, setActivePage, user, orgName, onLogout }) {
  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden font-sans">
      <Sidebar activePage={activePage} setActivePage={setActivePage} onLogout={onLogout} />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Navbar user={user} orgName={orgName} />
        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  );
}

export function PageHeader({ title, description, actionButton }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 pb-4 border-b border-slate-200">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{title}</h1>
        {description && <p className="text-sm text-slate-500 mt-1">{description}</p>}
      </div>
      {actionButton && <div className="mt-4 sm:mt-0">{actionButton}</div>}
    </div>
  );
}

export function StatCard({ title, value, change, icon: Icon, trend = 'up' }) {
  return (
    <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm flex items-center justify-between">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</p>
        <h3 className="text-2xl font-bold text-slate-900 mt-1">{value}</h3>
        {change && (
          <p className={`text-xs font-medium mt-1 flex items-center ${trend === 'up' ? 'text-emerald-600' : 'text-rose-600'}`}>
            <span>{change}</span>
            <span className="text-slate-400 ml-1">vs last month</span>
          </p>
        )}
      </div>
      {Icon && (
        <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
          <Icon size={24} />
        </div>
      )}
    </div>
  );
}
