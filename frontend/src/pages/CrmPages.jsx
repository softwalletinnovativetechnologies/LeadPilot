import React from 'react';
import { PageHeader, StatCard } from '../components/CommonComponents';
import { Users, DollarSign, TrendingUp, CheckCircle, Plus } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

const chartData = [
  { name: 'Jan', revenue: 4000, leads: 240 },
  { name: 'Feb', revenue: 3000, leads: 198 },
  { name: 'Mar', revenue: 5000, leads: 320 },
  { name: 'Apr', revenue: 7800, leads: 450 },
  { name: 'May', revenue: 6900, leads: 410 },
  { name: 'Jun', revenue: 9500, leads: 580 },
];

export function DashboardMain() {
  return (
    <div>
      <PageHeader title="Main Dashboard" description="Overview of key performance metrics, pipeline health, and lead velocity." />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        <StatCard title="Total Leads" value="1,248" change="+14.2%" icon={Users} trend="up" />
        <StatCard title="Pipeline Value" value="$148,900" change="+8.1%" icon={DollarSign} trend="up" />
        <StatCard title="Conversion Rate" value="24.8%" change="+3.4%" icon={TrendingUp} trend="up" />
        <StatCard title="Closed Deals" value="84" change="+12.5%" icon={CheckCircle} trend="up" />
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
  return (
    <div>
      <PageHeader title="Leads Management" description="Track, qualify, and convert inbound leads." actionButton={<button className="flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-semibold shadow-sm transition-colors"><Plus size={16} /><span>Add Lead</span></button>} />
      <div className="bg-white rounded-xl p-12 text-center border border-slate-200 shadow-sm">
        <h3 className="text-lg font-semibold text-slate-800">Leads Module Ready</h3>
        <p className="text-sm text-slate-500 mt-1">Multi-tenant lead records connected to backend database.</p>
      </div>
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
