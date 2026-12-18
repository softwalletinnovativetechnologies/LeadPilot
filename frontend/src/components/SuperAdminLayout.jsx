import React, { useState, useEffect } from 'react';
import { 
  Building2, Users, CreditCard, BarChart3, Shield, Activity, 
  Search, CheckCircle2, XCircle, Plus, Edit, RefreshCw, 
  DollarSign, LogOut, ChevronRight
} from 'lucide-react';
import { 
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, 
  CartesianGrid, BarChart, Bar 
} from 'recharts';
import api from '../services/api';

export function SuperAdminLayout({ user, onLogout, children, activeTab, setActiveTab }) {
  const navItems = [
    { id: 'overview', label: 'Platform Overview', icon: Activity },
    { id: 'organizations', label: 'Organization Management', icon: Building2 },
    { id: 'users', label: 'Global Users', icon: Users },
    { id: 'subscriptions', label: 'Subscription & Plans', icon: CreditCard },
    { id: 'analytics', label: 'Platform Analytics', icon: BarChart3 },
    { id: 'audit', label: 'Audit Logs', icon: Shield },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col md:flex-row font-sans">
      <aside className="w-full md:w-64 bg-slate-900 border-r border-slate-800 flex flex-col justify-between shrink-0">
        <div>
          <div className="p-6 border-b border-slate-800 flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center font-bold text-white shadow-lg">
              LP
            </div>
            <div>
              <h1 className="font-bold text-base tracking-tight text-white">LeadPilot SaaS</h1>
              <span className="text-xs px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-400 font-medium">Super Admin</span>
            </div>
          </div>
          <nav className="p-4 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                    active 
                      ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30' 
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                  }`}
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-800">
          <div className="flex items-center space-x-3 mb-4 px-2">
            <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center font-bold text-indigo-400">
              {user?.name?.[0] || 'S'}
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-semibold text-white truncate">{user?.name || 'Super Admin'}</p>
              <p className="text-xs text-slate-400 truncate">{user?.email || 'admin@leadpilot.com'}</p>
            </div>
          </div>
          <button
            onClick={onLogout}
            className="w-full flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 transition-all border border-rose-500/20"
          >
            <LogOut size={16} />
            <span>Secure Admin Logout</span>
          </button>
        </div>
      </aside>
      <main className="flex-1 p-6 md:p-8 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}

export function SuperAdminOrganizations() {
  const [organizations, setOrganizations] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedOrg, setSelectedOrg] = useState(null);

  const fetchOrgs = async () => {
    try {
      const res = await api.get(`/super-admin/organizations?search=${search}&status=${statusFilter}`);
      setOrganizations(res.data.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchOrgs();
  }, [search, statusFilter]);

  const toggleOrgStatus = async (id, currentStatus) => {
    try {
      await api.put(`/super-admin/organizations/${id}/status`, { isActive: !currentStatus });
      fetchOrgs();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update status');
    }
  };

  const openDetails = async (id) => {
    try {
      const res = await api.get(`/super-admin/organizations/${id}`);
      setSelectedOrg(res.data.data);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Organization Management</h2>
          <p className="text-slate-400 text-sm">Manage multi-tenant SaaS organizations, status, and subscription usage.</p>
        </div>
        <div className="flex items-center space-x-3">
          <input 
            type="text" 
            placeholder="Search organizations..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="px-4 py-2 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl shadow-xl overflow-hidden">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/50 text-xs font-semibold uppercase text-slate-400">
                <th className="p-4">Organization</th>
                <th className="p-4">Plan</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {organizations.map((org) => (
                <tr key={org._id} className="hover:bg-slate-800/30 cursor-pointer" onClick={() => openDetails(org._id)}>
                  <td className="p-4 font-medium text-white">{org.name}</td>
                  <td className="p-4 text-slate-300">{org.subscriptionPlan}</td>
                  <td className="p-4">{org.isActive ? 'Active' : 'Suspended'}</td>
                  <td className="p-4 text-right" onClick={(e) => e.stopPropagation()}>
                    <button onClick={() => toggleOrgStatus(org._id, org.isActive)} className="px-3 py-1 bg-slate-800 text-xs rounded">
                      {org.isActive ? 'Suspend' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl h-fit">
          {selectedOrg ? (
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-white">{selectedOrg.organization.name}</h3>
              <p className="text-xs text-slate-400">Users: {selectedOrg.usage.userCount} | Leads: {selectedOrg.usage.leadCount}</p>
            </div>
          ) : (
            <p className="text-sm text-slate-400">Select an organization to view details.</p>
          )}
        </div>
      </div>
    </div>
  );
}


export function SuperAdminOverview() {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/super-admin/overview')
      .then(res => {
        setOverview(res.data.data);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, []);

  if (loading) {
    return <div className="text-slate-400 p-6">Loading platform overview...</div>;
  }

  return (
    <div className="space-y-6 animate-fadeIn">
      <div>
        <h2 className="text-2xl font-bold text-white tracking-tight">Platform Overview</h2>
        <p className="text-slate-400 text-sm">High-level metrics across all LeadPilot SaaS tenants and users.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
          <p className="text-sm font-medium text-slate-400">Total Organizations</p>
          <p className="text-3xl font-extrabold text-white mt-2">{overview?.totalOrganizations || 0}</p>
          <p className="text-xs text-emerald-400 mt-2">{overview?.activeOrganizations || 0} active</p>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
          <p className="text-sm font-medium text-slate-400">Global Users</p>
          <p className="text-3xl font-extrabold text-white mt-2">{overview?.totalUsers || 0}</p>
          <p className="text-xs text-slate-400 mt-2">Across all tenants</p>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
          <p className="text-sm font-medium text-slate-400">Monthly Recurring Revenue</p>
          <p className="text-3xl font-extrabold text-emerald-400 mt-2">${overview?.monthlyRecurringRevenue || 0}</p>
          <p className="text-xs text-slate-400 mt-2">MRR</p>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
          <p className="text-sm font-medium text-slate-400">Total Platform Revenue</p>
          <p className="text-3xl font-extrabold text-white mt-2">${overview?.totalPlatformRevenue || 0}</p>
          <p className="text-xs text-slate-400 mt-2">All time</p>
        </div>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <h3 className="text-lg font-bold text-white mb-4">Recent Audit Activity</h3>
        <div className="space-y-3">
          {overview?.recentAuditLogs?.length > 0 ? (
            overview.recentAuditLogs.map((log) => (
              <div key={log._id} className="flex items-center justify-between p-3 bg-slate-950/40 rounded-xl border border-slate-800 text-sm">
                <div>
                  <span className="font-semibold text-white">{log.adminEmail}</span>
                  <span className="text-slate-400 ml-2">performed {log.action} on {log.targetType}</span>
                </div>
                <span className="text-xs text-slate-500">{new Date(log.createdAt).toLocaleString()}</span>
              </div>
            ))
          ) : (
            <p className="text-sm text-slate-400">No recent audit logs.</p>
          )}
        </div>
      </div>
    </div>
  );
}

export function SuperAdminUsers() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    api.get(`/super-admin/users?search=${search}`)
      .then(res => setUsers(res.data.data))
      .catch(err => console.error(err));
  }, [search]);

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Global Users</h2>
          <p className="text-slate-400 text-sm">Manage global users across all organizations.</p>
        </div>
        <input 
          type="text" 
          placeholder="Search users..." 
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="px-4 py-2 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>
      <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl overflow-hidden">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-950/50 text-xs font-semibold uppercase text-slate-400">
              <th className="p-4">Name</th>
              <th className="p-4">Email</th>
              <th className="p-4">Role</th>
              <th className="p-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {users.map((u) => (
              <tr key={u._id} className="hover:bg-slate-800/30">
                <td className="p-4 font-medium text-white">{u.name}</td>
                <td className="p-4 text-slate-300">{u.email}</td>
                <td className="p-4 text-slate-300">{u.role}</td>
                <td className="p-4">{u.isActive !== false ? 'Active' : 'Inactive'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}


export function SuperAdminSubscriptions() {
  const [subscriptions, setSubscriptions] = useState([]);
  const [plans, setPlans] = useState([]);
  const [paymentHistory, setPaymentHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.get('/super-admin/subscriptions')
      .then(res => {
        const data = res.data?.data || {};
        setSubscriptions(Array.isArray(data.subscriptions) ? data.subscriptions : []);
        setPlans(Array.isArray(data.plans) ? data.plans : []);
        setPaymentHistory(Array.isArray(data.paymentHistory) ? data.paymentHistory : []);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setError('Failed to load subscriptions data');
        setLoading(false);
      });
  }, []);

  if (loading) {
    return <div className="text-slate-400 p-6">Loading subscriptions and plans...</div>;
  }

  if (error) {
    return <div className="text-rose-400 p-6">{error}</div>;
  }

  return (
    <div className="space-y-6 animate-fadeIn">
      <div>
        <h2 className="text-2xl font-bold text-white tracking-tight">Subscriptions & Plans</h2>
        <p className="text-slate-400 text-sm">Manage tenant billing subscriptions and plan tiers.</p>
      </div>
      <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl overflow-hidden">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-950/50 text-xs font-semibold uppercase text-slate-400">
              <th className="p-4">Organization</th>
              <th className="p-4">Status</th>
              <th className="p-4">Current Period End</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {Array.isArray(subscriptions) && subscriptions.length > 0 ? (
              subscriptions.map((sub) => (
                <tr key={sub._id} className="hover:bg-slate-800/30">
                  <td className="p-4 font-medium text-white">{sub.organizationId?.name || 'N/A'}</td>
                  <td className="p-4 text-slate-300 capitalize">{sub.status}</td>
                  <td className="p-4 text-slate-300">{sub.currentPeriodEnd ? new Date(sub.currentPeriodEnd).toLocaleDateString() : 'N/A'}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="3" className="p-6 text-center text-slate-400">No subscriptions found.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function SuperAdminAnalytics() {
  const [analytics, setAnalytics] = useState(null);

  useEffect(() => {
    api.get('/super-admin/analytics')
      .then(res => setAnalytics(res.data.data))
      .catch(err => console.error(err));
  }, []);

  return (
    <div className="space-y-6 animate-fadeIn">
      <div>
        <h2 className="text-2xl font-bold text-white tracking-tight">Platform Analytics</h2>
        <p className="text-slate-400 text-sm">Revenue growth, organization growth, and platform metrics.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
          <h3 className="text-lg font-bold text-white mb-4">Monthly Revenue</h3>
          <div className="h-64">
            {analytics?.monthlyRevenue ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analytics.monthlyRevenue}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="month" stroke="#94a3b8" />
                  <YAxis stroke="#94a3b8" />
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#fff' }} />
                  <Area type="monotone" dataKey="revenue" stroke="#6366f1" fill="#6366f1" fillOpacity={0.2} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-slate-400">Loading chart...</div>
            )}
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
          <h3 className="text-lg font-bold text-white mb-4">Organization Growth</h3>
          <div className="h-64">
            {analytics?.organizationGrowth ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.organizationGrowth}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="month" stroke="#94a3b8" />
                  <YAxis stroke="#94a3b8" />
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#fff' }} />
                  <Bar dataKey="organizations" fill="#8b5cf6" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-slate-400">Loading chart...</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function SuperAdminAuditLogs() {
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    api.get('/super-admin/audit-logs')
      .then(res => setLogs(res.data.data))
      .catch(err => console.error(err));
  }, []);

  return (
    <div className="space-y-6 animate-fadeIn">
      <div>
        <h2 className="text-2xl font-bold text-white tracking-tight">Audit Logs</h2>
        <p className="text-slate-400 text-sm">Immutable trail of administrative and security actions.</p>
      </div>
      <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl overflow-hidden">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-950/50 text-xs font-semibold uppercase text-slate-400">
              <th className="p-4">Admin Email</th>
              <th className="p-4">Action</th>
              <th className="p-4">Target Type</th>
              <th className="p-4">Timestamp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {logs.map((log) => (
              <tr key={log._id} className="hover:bg-slate-800/30">
                <td className="p-4 font-medium text-white">{log.adminEmail}</td>
                <td className="p-4 text-slate-300">{log.action}</td>
                <td className="p-4 text-slate-300">{log.targetType}</td>
                <td className="p-4 text-slate-400 text-xs">{new Date(log.createdAt).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

        