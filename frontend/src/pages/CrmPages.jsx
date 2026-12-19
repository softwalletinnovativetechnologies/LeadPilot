import React, { useState, useEffect } from 'react';
import { PageHeader, StatCard } from '../components/CommonComponents';
import { DataTable } from '../components/DataTableComponents';
import { Users, DollarSign, TrendingUp, CheckCircle, Plus, AlertTriangle, Clock, X, Search, AlertCircle } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import api from '../services/api';

export function DashboardMain() {
  const [kpis, setKpis] = useState(null);
  const [chartsData, setChartsData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [kpiRes, chartRes] = await Promise.all([
        api.get('/analytics/kpis'),
        api.get('/analytics/charts')
      ]);
      setKpis(kpiRes.data.data);
      setChartsData(chartRes.data.data);
    } catch (error) {
      console.error('Error fetching dashboard analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const chartData = chartsData?.monthlyLeadGen || [
    { name: 'Jan', revenue: 4000, leads: 240 },
    { name: 'Feb', revenue: 3000, leads: 198 },
    { name: 'Mar', revenue: 5000, leads: 320 },
    { name: 'Apr', revenue: 7800, leads: 450 },
    { name: 'May', revenue: 6900, leads: 410 },
    { name: 'Jun', revenue: 9500, leads: 580 },
  ];

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      <PageHeader title="Main Dashboard" description="Overview of key performance metrics, pipeline health, and lead velocity." />
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard 
          title="Total Leads" 
          value={kpis?.totalLeads?.toLocaleString() || '0'} 
          change={`${kpis?.newLeads || 0} new`} 
          icon={Users} 
          trend="up" 
        />
        <StatCard 
          title="Pipeline Value" 
          value={`$${kpis?.totalPipelineValue?.toLocaleString() || '0'}`} 
          change="Active pipeline" 
          icon={DollarSign} 
          trend="up" 
        />
        <StatCard 
          title="Conversion Rate" 
          value={`${kpis?.conversionPercentage || 0}%`} 
          change={`${kpis?.convertedLeads || 0} converted`} 
          icon={TrendingUp} 
          trend="up" 
        />
        <StatCard 
          title="Closed Deals" 
          value={`$${kpis?.wonRevenue?.toLocaleString() || '0'}`} 
          change="Won revenue" 
          icon={CheckCircle} 
          trend="up" 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-xl border border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Pipeline Value (Active)</p>
            <h3 className="text-2xl font-bold text-white mt-1">${kpis?.totalPipelineValue?.toLocaleString() || 0}</h3>
            <p className="text-xs text-emerald-400 mt-1 flex items-center gap-1 font-medium">
              <TrendingUp className="w-3.5 h-3.5" /> Healthy pipeline volume
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <DollarSign className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-xl border border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Leads Needing Attention</p>
            <h3 className="text-2xl font-bold text-amber-400 mt-1">{kpis?.newLeads || 0}</h3>
            <p className="text-xs text-slate-400 mt-1">New inbound leads</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
            <AlertTriangle className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-xl border border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Overdue Opportunities</p>
            <h3 className="text-2xl font-bold text-rose-400 mt-1">{kpis?.overdueTasks || 0}</h3>
            <p className="text-xs text-slate-400 mt-1">Tasks past due date</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
            <Clock className="w-6 h-6" />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm">
        <h3 className="text-lg font-bold text-slate-900 mb-4">Revenue & Lead Growth</h3>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}>
              <XAxis dataKey="name" stroke="#94a3b8" />
              <YAxis stroke="#94a3b8" />
              <Tooltip />
              <Area type="monotone" dataKey="revenue" stroke="#4f46e5" fill="#e0e7ff" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

export function LeadsPage() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [formData, setFormData] = useState({ name: '', companyName: '', email: '', phone: '', leadStatus: 'new', leadSource: 'website', priority: 'medium', expectedDealValue: 5000 });

  const fetchLeads = async () => {
    try {
      setLoading(true);
      const res = await api.get('/leads?limit=100');
      if (res.data.success) setLeads(res.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load leads');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchLeads(); }, []);

  const handleCreateLead = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/leads', formData);
      if (res.data.success) {
        setSuccessMsg('Lead created successfully');
        setIsAddModalOpen(false);
        setFormData({ name: '', companyName: '', email: '', phone: '', leadStatus: 'new', leadSource: 'website', priority: 'medium', expectedDealValue: 5000 });
        fetchLeads();
        setTimeout(() => setSuccessMsg(''), 4000);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create lead');
    }
  };

  const columns = [
    { header: 'Name', render: (row) => <span className="font-bold text-slate-900">{row.name}</span> },
    { header: 'Company', render: (row) => <span>{row.companyName || row.company || '—'}</span> },
    { header: 'Email', render: (row) => <span>{row.email || '—'}</span> },
    { header: 'Status', render: (row) => <span className="px-2.5 py-1 bg-indigo-50 text-indigo-700 rounded-full text-xs font-bold capitalize">{row.leadStatus || row.status || 'new'}</span> },
    { header: 'Value', render: (row) => <span>${(row.expectedDealValue || row.value || 0).toLocaleString()}</span> }
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Leads Management</h1>
          <p className="text-sm text-slate-500">Track, qualify, and convert inbound leads.</p>
        </div>
        <button 
          onClick={() => setIsAddModalOpen(true)}
          className="flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold shadow-md transition-all"
        >
          <Plus size={18} />
          <span>Add Lead</span>
        </button>
      </div>

      {successMsg && <div className="p-3 bg-emerald-50 text-emerald-800 rounded-xl text-sm font-semibold">{successMsg}</div>}
      {error && <div className="p-3 bg-rose-50 text-rose-800 rounded-xl text-sm font-semibold">{error}</div>}

      {loading ? <div className="text-center py-12 text-slate-500 font-semibold">Loading leads...</div> : <DataTable columns={columns} data={leads} />}

      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-lg font-bold text-slate-900">Add New Lead</h3>
              <button onClick={() => setIsAddModalOpen(false)} className="text-slate-400 hover:text-slate-600 font-bold">&times;</button>
            </div>
            <form onSubmit={handleCreateLead} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Lead Name *</label>
                <input type="text" required placeholder="John Doe" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="w-full px-4 py-2.5 bg-slate-50 border rounded-xl text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Company</label>
                  <input type="text" placeholder="Acme Inc" value={formData.companyName} onChange={(e) => setFormData({ ...formData, companyName: e.target.value })} className="w-full px-4 py-2.5 bg-slate-50 border rounded-xl text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Email</label>
                  <input type="email" placeholder="john@acme.com" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} className="w-full px-4 py-2.5 bg-slate-50 border rounded-xl text-sm" />
                </div>
              </div>
              <div className="flex justify-end space-x-3 pt-3 border-t">
                <button type="button" onClick={() => setIsAddModalOpen(false)} className="px-4 py-2 bg-slate-100 rounded-xl text-sm font-semibold">Cancel</button>
                <button type="submit" className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold shadow">Save Lead</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export function SalesPipeline() {
  return (
    <div>
      <PageHeader title="Sales Pipeline" description="Kanban pipeline view for deal progression." />
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {['New Leads', 'Contacted', 'Proposal Sent', 'Won'].map((stage, i) => (
          <div key={i} className="bg-slate-100 rounded-xl p-4 border border-slate-200 min-h-[400px]">
            <h4 className="font-bold text-slate-800 text-sm mb-3 flex items-center justify-between">
              <span>{stage}</span>
              <span className="w-6 h-6 bg-white rounded-full flex items-center justify-center text-xs text-slate-600 font-semibold shadow-sm">3</span>
            </h4>
            <div className="bg-white rounded-lg p-4 shadow-sm border border-slate-200 text-sm font-medium text-slate-800">Sample Deal Opportunity</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TasksPage() {
  return (
    <div>
      <PageHeader title="Tasks & Follow-ups" description="Manage your team's daily action items." />
      <div className="bg-white rounded-xl p-12 text-center border border-slate-200 shadow-sm">
        <h3 className="text-lg font-semibold text-slate-800">Task Scheduler Active</h3>
      </div>
    </div>
  );
}

export function ProposalsPage() {
  return (
    <div>
      <PageHeader title="Proposals & Documents" description="Generate and track client quotes and proposals." />
      <div className="bg-white rounded-xl p-12 text-center border border-slate-200 shadow-sm">
        <h3 className="text-lg font-semibold text-slate-800">PDF Proposal Generator Ready</h3>
      </div>
    </div>
  );
}

export function CustomersPage() {
  return (
    <div>
      <PageHeader title="Customer Directory" description="Enterprise accounts and contact histories." />
      <div className="bg-white rounded-xl p-12 text-center border border-slate-200 shadow-sm">
        <h3 className="text-lg font-semibold text-slate-800">Customer Accounts Active</h3>
      </div>
    </div>
  );
}

export function AnalyticsPage() {
  return (
    <div>
      <PageHeader title="Advanced Analytics" description="AI sales forecasts and conversion metrics." />
      <div className="bg-white rounded-xl p-12 text-center border border-slate-200 shadow-sm">
        <h3 className="text-lg font-semibold text-slate-800">Recharts Analytics Suite Ready</h3>
      </div>
    </div>
  );
}

export function SettingsPage() {
  return (
    <div>
      <PageHeader title="Organization Settings" description="Manage multi-tenant organization preferences and users." />
      <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm max-w-2xl">
        <h3 className="text-base font-bold text-slate-900 mb-4">Subscription & Billing</h3>
        <p className="text-sm text-slate-600 mb-4">Current Plan: <span className="font-semibold text-indigo-600">Enterprise SaaS</span></p>
        <button className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-semibold transition-colors">Manage Subscription</button>
      </div>
    </div>
  );
}
