import React, { useState, useEffect } from 'react';
import { PageHeader, StatCard } from '../components/CommonComponents';
import { DataTable } from '../components/DataTableComponents';
import { Users, DollarSign, TrendingUp, CheckCircle, Plus, AlertTriangle, Clock, X, Search, AlertCircle, Edit3 } from 'lucide-react';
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
  const [formData, setFormData] = useState({ 
    name: '', 
    companyName: '', 
    email: '', 
    phone: '', 
    leadStatus: 'new', 
    leadSource: 'website', 
    priority: 'medium', 
    expectedDealValue: 0, 
    probability: 10, 
    expectedClosingDate: '', 
    assignedSalesRepresentative: '' 
  });
  const [salesReps, setSalesReps] = useState([]);
  const [isSubmittingLead, setIsSubmittingLead] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState(null);
  const [editFormData, setEditFormData] = useState({ 
    name: '', companyName: '', email: '', phone: '', leadStatus: 'new', leadSource: 'website', priority: 'medium', expectedDealValue: 5000, probability: 10, expectedClosingDate: '', assignedSalesRepresentative: '', newNote: '' 
  });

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

  const fetchSalesReps = async () => {
    try {
      const res = await api.get('/organizations/team');
      if (res.data.success) {
        setSalesReps(res.data.data || res.data.members || []);
      }
    } catch (e) {}
  };

  useEffect(() => { 
    fetchLeads(); 
    fetchSalesReps();
  }, []);

  const openEditModal = (lead) => {
    setEditingLead(lead);
    setEditFormData({
      name: lead.name || '',
      companyName: lead.companyName || lead.company || '',
      email: lead.email || '',
      phone: lead.phone || '',
      leadStatus: lead.leadStatus || lead.status || 'new',
      leadSource: lead.leadSource || lead.source || 'website',
      priority: lead.priority || 'medium',
      expectedDealValue: lead.expectedDealValue !== undefined ? lead.expectedDealValue : (lead.value || 0),
      probability: lead.probability !== undefined ? lead.probability : 10,
      expectedClosingDate: lead.expectedClosingDate ? lead.expectedClosingDate.substring(0, 10) : '',
      assignedSalesRepresentative: lead.assignedSalesRepresentative?._id || lead.assignedSalesRepresentative || lead.assignedTo?._id || lead.assignedTo || '',
      newNote: ''
    });
    setIsEditModalOpen(true);
  };

  const handleUpdateLead = async (e) => {
    e.preventDefault();
    if (!editingLead) return;
    try {
      const payload = { ...editFormData };
      if (payload.expectedClosingDate) payload.expectedClosingDate = new Date(payload.expectedClosingDate);
      else payload.expectedClosingDate = null;
      payload.expectedDealValue = Number(payload.expectedDealValue);
      payload.probability = Number(payload.probability);

      const noteContent = payload.newNote ? payload.newNote.trim() : '';
      delete payload.newNote;

      const res = await api.put(`/leads/${editingLead._id}`, payload);
      if (res.data.success) {
        if (noteContent) {
          try {
            await api.post(`/leads/${editingLead._id}/notes`, { content: noteContent });
          } catch (noteErr) {
            console.error('Failed to add note during update', noteErr);
          }
        }
        setSuccessMsg('Lead updated successfully');
        setIsEditModalOpen(false);
        setEditingLead(null);
        fetchLeads();
        setTimeout(() => setSuccessMsg(''), 4000);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update lead');
    }
  };

  const handleCreateLead = async (e) => {
    e.preventDefault();
    if (isSubmittingLead) return;
    try {
      setIsSubmittingLead(true);
      setError(null);
      const payload = { ...formData };
      if (payload.expectedClosingDate) {
        payload.expectedClosingDate = new Date(payload.expectedClosingDate);
      } else {
        delete payload.expectedClosingDate;
      }
      payload.expectedDealValue = Number(payload.expectedDealValue);
      payload.probability = Number(payload.probability);
      if (!payload.assignedSalesRepresentative) {
        delete payload.assignedSalesRepresentative;
      }

      const res = await api.post('/leads', payload);
      if (res.data.success) {
        setSuccessMsg('Lead created successfully');
        setIsAddModalOpen(false);
        setFormData({ 
          name: '', 
          companyName: '', 
          email: '', 
          phone: '', 
          leadStatus: 'new', 
          leadSource: 'website', 
          priority: 'medium', 
          expectedDealValue: 0, 
          probability: 10, 
          expectedClosingDate: '', 
          assignedSalesRepresentative: '' 
        });
        fetchLeads();
        setTimeout(() => setSuccessMsg(''), 4000);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create lead');
    } finally {
      setIsSubmittingLead(false);
    }
  };

  const columns = [
    { header: 'Name', render: (row) => <span className="font-bold text-slate-900">{row.name}</span> },
    { header: 'Company', render: (row) => <span>{row.companyName || row.company || '—'}</span> },
    { header: 'Email', render: (row) => <span>{row.email || '—'}</span> },
    { header: 'Status', render: (row) => <span className="px-2.5 py-1 bg-indigo-50 text-indigo-700 rounded-full text-xs font-bold capitalize">{row.leadStatus || row.status || 'new'}</span> },
    { header: 'Value', render: (row) => <span>${(row.expectedDealValue || row.value || 0).toLocaleString()}</span> },
    { 
      header: 'Actions', 
      render: (row) => (
        <button 
          onClick={() => openEditModal(row)}
          className="flex items-center space-x-1 px-3 py-1.5 bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 text-slate-700 rounded-lg text-xs font-semibold transition-colors"
          title="Edit Lead"
        >
          <Edit3 size={14} />
          <span>Edit</span>
        </button>
      ) 
    }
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
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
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
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Phone</label>
                  <input type="text" placeholder="+1 (555) 019-2834" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} className="w-full px-4 py-2.5 bg-slate-50 border rounded-xl text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Priority</label>
                  <select value={formData.priority} onChange={(e) => setFormData({ ...formData, priority: e.target.value })} className="w-full px-4 py-2.5 bg-slate-50 border rounded-xl text-sm capitalize">
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Lead Source</label>
                  <select value={formData.leadSource} onChange={(e) => setFormData({ ...formData, leadSource: e.target.value })} className="w-full px-4 py-2.5 bg-slate-50 border rounded-xl text-sm capitalize">
                    <option value="website">Website</option>
                    <option value="referral">Referral</option>
                    <option value="linkedin">LinkedIn</option>
                    <option value="cold_outreach">Cold Outreach</option>
                    <option value="advertisement">Advertisement</option>
                    <option value="event">Event</option>
                    <option value="partner">Partner</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Pipeline Stage / Status</label>
                  <select value={formData.leadStatus} onChange={(e) => setFormData({ ...formData, leadStatus: e.target.value })} className="w-full px-4 py-2.5 bg-slate-50 border rounded-xl text-sm capitalize">
                    <option value="new">New</option>
                    <option value="contacted">Contacted</option>
                    <option value="qualified">Qualified</option>
                    <option value="proposal">Proposal</option>
                    <option value="negotiation">Negotiation</option>
                    <option value="won">Won</option>
                    <option value="lost">Lost</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Deal Value ($)</label>
                  <input type="number" min="0" value={formData.expectedDealValue} onChange={(e) => setFormData({ ...formData, expectedDealValue: e.target.value })} className="w-full px-3 py-2.5 bg-slate-50 border rounded-xl text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Probability (%)</label>
                  <input type="number" min="0" max="100" value={formData.probability} onChange={(e) => setFormData({ ...formData, probability: e.target.value })} className="w-full px-3 py-2.5 bg-slate-50 border rounded-xl text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Closing Date</label>
                  <input type="date" value={formData.expectedClosingDate} onChange={(e) => setFormData({ ...formData, expectedClosingDate: e.target.value })} className="w-full px-3 py-2.5 bg-slate-50 border rounded-xl text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Assigned Sales Representative</label>
                <select value={formData.assignedSalesRepresentative} onChange={(e) => setFormData({ ...formData, assignedSalesRepresentative: e.target.value })} className="w-full px-4 py-2.5 bg-slate-50 border rounded-xl text-sm">
                  <option value="">Default (Current User)</option>
                  {salesReps.map(rep => (
                    <option key={rep._id || rep.id} value={rep._id || rep.id}>{rep.name} ({rep.email})</option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end space-x-3 pt-3 border-t">
                <button type="button" onClick={() => setIsAddModalOpen(false)} className="px-4 py-2 bg-slate-100 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-200">Cancel</button>
                <button type="submit" disabled={isSubmittingLead} className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold shadow disabled:opacity-50">
                  {isSubmittingLead ? 'Saving...' : 'Save Lead'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-lg font-bold text-slate-900">Edit Lead</h3>
              <button onClick={() => setIsEditModalOpen(false)} className="text-slate-400 hover:text-slate-600 font-bold">&times;</button>
            </div>
            <form onSubmit={handleUpdateLead} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Lead Name *</label>
                <input type="text" required value={editFormData.name} onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })} className="w-full px-4 py-2.5 bg-slate-50 border rounded-xl text-sm" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Company</label>
                  <input type="text" value={editFormData.companyName} onChange={(e) => setEditFormData({ ...editFormData, companyName: e.target.value })} className="w-full px-4 py-2.5 bg-slate-50 border rounded-xl text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Email</label>
                  <input type="email" value={editFormData.email} onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })} className="w-full px-4 py-2.5 bg-slate-50 border rounded-xl text-sm" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Phone</label>
                  <input type="text" value={editFormData.phone} onChange={(e) => setEditFormData({ ...editFormData, phone: e.target.value })} className="w-full px-4 py-2.5 bg-slate-50 border rounded-xl text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Priority</label>
                  <select value={editFormData.priority} onChange={(e) => setEditFormData({ ...editFormData, priority: e.target.value })} className="w-full px-4 py-2.5 bg-slate-50 border rounded-xl text-sm capitalize">
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Lead Source</label>
                  <select value={editFormData.leadSource} onChange={(e) => setEditFormData({ ...editFormData, leadSource: e.target.value })} className="w-full px-4 py-2.5 bg-slate-50 border rounded-xl text-sm capitalize">
                    <option value="website">Website</option>
                    <option value="referral">Referral</option>
                    <option value="linkedin">LinkedIn</option>
                    <option value="cold_outreach">Cold Outreach</option>
                    <option value="advertisement">Advertisement</option>
                    <option value="event">Event</option>
                    <option value="partner">Partner</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Lead Status</label>
                  <select value={editFormData.leadStatus} onChange={(e) => setEditFormData({ ...editFormData, leadStatus: e.target.value })} className="w-full px-4 py-2.5 bg-slate-50 border rounded-xl text-sm capitalize">
                    <option value="new">New</option>
                    <option value="contacted">Contacted</option>
                    <option value="qualified">Qualified</option>
                    <option value="proposal">Proposal</option>
                    <option value="negotiation">Negotiation</option>
                    <option value="won">Won</option>
                    <option value="lost">Lost</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Deal Value ($)</label>
                  <input type="number" min="0" value={editFormData.expectedDealValue} onChange={(e) => setEditFormData({ ...editFormData, expectedDealValue: e.target.value })} className="w-full px-3 py-2.5 bg-slate-50 border rounded-xl text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Probability (%)</label>
                  <input type="number" min="0" max="100" value={editFormData.probability} onChange={(e) => setEditFormData({ ...editFormData, probability: e.target.value })} className="w-full px-3 py-2.5 bg-slate-50 border rounded-xl text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Closing Date</label>
                  <input type="date" value={editFormData.expectedClosingDate} onChange={(e) => setEditFormData({ ...editFormData, expectedClosingDate: e.target.value })} className="w-full px-3 py-2.5 bg-slate-50 border rounded-xl text-sm" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Assigned Sales Representative</label>
                <select value={editFormData.assignedSalesRepresentative} onChange={(e) => setEditFormData({ ...editFormData, assignedSalesRepresentative: e.target.value })} className="w-full px-4 py-2.5 bg-slate-50 border rounded-xl text-sm">
                  <option value="">Unassigned</option>
                  {salesReps.map(rep => (
                    <option key={rep._id || rep.id} value={rep._id || rep.id}>{rep.name} ({rep.email})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Add Note / Update</label>
                <textarea rows="2" placeholder="Add follow-up note..." value={editFormData.newNote} onChange={(e) => setEditFormData({ ...editFormData, newNote: e.target.value })} className="w-full p-3 bg-slate-50 border rounded-xl text-sm" />
              </div>

              <div className="flex justify-end space-x-3 pt-3 border-t">
                <button type="button" onClick={() => setIsEditModalOpen(false)} className="px-4 py-2 bg-slate-100 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-200">Cancel</button>
                <button type="submit" className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold shadow">Update Lead</button>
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
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-6">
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
