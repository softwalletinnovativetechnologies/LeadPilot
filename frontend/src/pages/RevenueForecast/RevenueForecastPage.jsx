import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, DollarSign, Target, ShieldAlert, Award, PieChart, 
  Calendar, Filter, RefreshCw, ArrowUpRight, CheckCircle2, 
  AlertTriangle, Sparkles, Building2, BarChart3, ChevronDown, Download
} from 'lucide-react';
import { 
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, 
  CartesianGrid, BarChart, Bar, PieChart as RechartsPie, Pie, Cell, Legend, LineChart, Line
} from 'recharts';
import api from '../../services/api';
import { PageHeader, StatCard } from '../../components/CommonComponents';

function formatCurrency(val) {
  if (val === undefined || val === null || isNaN(val)) return '$0';
  const num = Number(val);
  if (num === 0) return '$0';
  if (Math.abs(num) >= 1000000) {
    return `$${(num / 1000000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (Math.abs(num) >= 1000) {
    return `$${(num / 1000).toFixed(num % 1000 === 0 ? 0 : 1).replace(/\.0$/, '')}K`;
  }
  return `$${Math.round(num).toLocaleString()}`;
}

export function RevenueForecastPage() {
  const [period, setPeriod] = useState('current_month');
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [overview, setOverview] = useState(null);
  const [scenarios, setScenarios] = useState(null);
  const [trends, setTrends] = useState(null);
  const [accuracy, setAccuracy] = useState(null);
  const [insights, setInsights] = useState(null);
  const [error, setError] = useState(null);

  const fetchForecastData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [overviewRes, scenariosRes, trendsRes, accuracyRes, insightsRes] = await Promise.all([
        api.get(`/revenue-forecast/overview?period=${period}`),
        api.get(`/revenue-forecast/scenarios?period=${period}`),
        api.get(`/revenue-forecast/trends?period=${period}`),
        api.get('/revenue-forecast/accuracy'),
        api.get(`/revenue-forecast/insights?period=${period}`)
      ]);

      setOverview(overviewRes.data.data);
      setScenarios(scenariosRes.data.data);
      setTrends(trendsRes.data.data);
      setAccuracy(accuracyRes.data.data);
      setInsights(insightsRes.data.data);
    } catch (err) {
      console.error('Error loading revenue forecast data:', err);
      setError('Failed to load real organization revenue forecast data. Please verify backend connection.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchForecastData();
  }, [period]);

  const handleGenerateForecast = async () => {
    try {
      setGenerating(true);
      await api.post('/revenue-forecast/generate', { period });
      await fetchForecastData();
    } catch (err) {
      console.error('Error generating forecast snapshot:', err);
      alert('Failed to generate forecast snapshot.');
    } finally {
      setGenerating(false);
    }
  };

  if (loading && !overview) {
    return (
      <div className="flex h-96 items-center justify-center">
        <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin" />
        <span className="ml-3 text-sm font-semibold text-slate-600">Loading AI Revenue Forecast Intelligence...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <PageHeader 
          title="AI Revenue Forecasting & Predictive Analytics" 
          description="Real-time probability-weighted CRM revenue projections, scenario analysis, and AI sales intelligence." 
        />
        <div className="flex items-center space-x-3 mb-6 sm:mb-0">
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="px-3.5 py-2 bg-white border border-slate-300 rounded-lg text-sm font-semibold text-slate-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="current_month">Current Month</option>
            <option value="next_3_months">Next 3 Months</option>
            <option value="next_6_months">Next 6 Months</option>
            <option value="current_quarter">Current Quarter</option>
            <option value="next_quarter">Next Quarter</option>
            <option value="current_financial_year">Current Financial Year</option>
          </select>
          <button
            onClick={handleGenerateForecast}
            disabled={generating}
            className="flex items-center space-x-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-semibold shadow-sm transition-all disabled:opacity-50"
          >
            {generating ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            <span>Generate Forecast</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-xl text-sm flex items-center space-x-2">
          <AlertTriangle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* Summary Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
        <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Expected Rev</p>
          <h3 className="text-xl font-bold text-slate-900 mt-1">${overview?.expectedRevenue?.toLocaleString() || 0}</h3>
          <span className="text-[11px] text-emerald-600 font-medium">Probability-weighted</span>
        </div>
        <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Best Case</p>
          <h3 className="text-xl font-bold text-indigo-600 mt-1">${overview?.bestCaseRevenue?.toLocaleString() || 0}</h3>
          <span className="text-[11px] text-indigo-500 font-medium">Optimistic upside</span>
        </div>
        <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Worst Case</p>
          <h3 className="text-xl font-bold text-amber-600 mt-1">${overview?.worstCaseRevenue?.toLocaleString() || 0}</h3>
          <span className="text-[11px] text-amber-500 font-medium">Conservative discount</span>
        </div>
        <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Closed Revenue</p>
          <h3 className="text-xl font-bold text-emerald-600 mt-1">${overview?.totalClosedRevenue?.toLocaleString() || 0}</h3>
          <span className="text-[11px] text-slate-400 font-medium">Actual won deals</span>
        </div>
        <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Open Pipeline</p>
          <h3 className="text-xl font-bold text-blue-600 mt-1">${overview?.totalOpenPipelineValue?.toLocaleString() || 0}</h3>
          <span className="text-[11px] text-blue-500 font-medium">Active CRM deals</span>
        </div>
        <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Forecast Accuracy</p>
          <h3 className="text-xl font-bold text-violet-600 mt-1">{accuracy?.averageAccuracyPercentage !== undefined && accuracy?.averageAccuracyPercentage !== null ? `${accuracy.averageAccuracyPercentage}%` : 'N/A'}</h3>
          <span className="text-[11px] text-violet-500 font-medium">{accuracy?.totalSnapshots > 0 ? 'Historical snapshot avg' : 'No historical data'}</span>
        </div>
      </div>

      {/* AI Revenue Insights Banner */}
      {insights && (
        <div className="bg-gradient-to-r from-indigo-900 to-slate-900 text-white rounded-2xl p-6 shadow-xl relative overflow-hidden">
          <div className="absolute right-0 top-0 translate-x-8 -translate-y-8 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"></div>
          <div className="flex items-center space-x-3 mb-3">
            <div className="p-2 bg-indigo-600/30 rounded-xl border border-indigo-500/30">
              <Sparkles className="w-5 h-5 text-indigo-400" />
            </div>
            <div>
              <h3 className="text-lg font-bold">AI Revenue Intelligence & Advisory</h3>
              <p className="text-xs text-indigo-300">Deterministic insights calculated from live organization CRM deals & conversion metrics</p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
            {insights.insights.map((ins, idx) => (
              <div key={idx} className="bg-white/10 backdrop-blur-md rounded-xl p-4 border border-white/10">
                <div className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-indigo-300 mb-1">
                  <span className={`w-2 h-2 rounded-full ${ins.type === 'growth' ? 'bg-emerald-400' : ins.type === 'risk' ? 'bg-rose-400' : 'bg-amber-400'}`}></span>
                  <span>{ins.title}</span>
                </div>
                <p className="text-sm text-slate-200">{ins.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Revenue Forecast Chart */}
        <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-slate-900">Monthly Revenue Forecast vs Actual</h3>
            <span className="text-xs font-semibold px-2.5 py-1 bg-indigo-50 text-indigo-700 rounded-md">Recharts Suite</span>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={overview?.monthlyForecast || []}>
                <defs>
                  <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="period" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip formatter={(value) => [`$${value.toLocaleString()}`, 'Revenue']} />
                <Area type="monotone" dataKey="revenue" stroke="#6366f1" strokeWidth={2} fillOpacity={1} fill="url(#colorRev)" name="Revenue" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Scenario Analysis */}
        <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-slate-900">Forecast Scenarios (Best / Expected / Worst)</h3>
            <span className="text-xs font-semibold px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded-md">Configurable Assumptions</span>
          </div>
          <div className="space-y-4 pt-2">
            <div className="p-4 bg-indigo-50/50 rounded-xl border border-indigo-100 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">Best Case Scenario</span>
                <p className="text-xs text-slate-600 mt-0.5">{scenarios?.bestCase?.assumption || 'Optimistic close rate (90% open pipeline + closed revenue).'}</p>
              </div>
              <div className="text-right">
                <h4 className="text-xl font-bold text-indigo-700">${scenarios?.bestCase?.revenue?.toLocaleString() || 0}</h4>
              </div>
            </div>
            <div className="p-4 bg-emerald-50/50 rounded-xl border border-emerald-100 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">Expected Case Scenario</span>
                <p className="text-xs text-slate-600 mt-0.5">{scenarios?.expectedCase?.assumption || 'Probability-weighted deal values based on pipeline stages.'}</p>
              </div>
              <div className="text-right">
                <h4 className="text-xl font-bold text-emerald-700">${scenarios?.expectedCase?.revenue?.toLocaleString() || 0}</h4>
              </div>
            </div>
            <div className="p-4 bg-amber-50/50 rounded-xl border border-amber-100 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-amber-600">Worst Case Scenario</span>
                <p className="text-xs text-slate-600 mt-0.5">{scenarios?.worstCase?.assumption || 'Conservative discounting (55% of weighted expected revenue).'}</p>
              </div>
              <div className="text-right">
                <h4 className="text-xl font-bold text-amber-700">${scenarios?.worstCase?.revenue?.toLocaleString() || 0}</h4>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sales Trend Analytics & Lead Source breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue by Lead Source */}
        <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm">
          <h3 className="text-base font-bold text-slate-900 mb-4">Revenue Concentration by Lead Source</h3>
          <div className="h-64 w-full">
            {trends?.revenueBySource?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={trends.revenueBySource} margin={{ top: 10, right: 10, left: 10, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="source" stroke="#94a3b8" fontSize={12} interval={0} angle={-15} textAnchor="end" />
                  <YAxis stroke="#94a3b8" fontSize={12} tickFormatter={(val) => `$${val >= 1000 ? (val/1000).toFixed(0) + 'K' : val}`} />
                  <Tooltip formatter={(val) => [formatCurrency(val), 'Revenue']} contentStyle={{ backgroundColor: '#fff', borderRadius: '0.5rem', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                  <Bar dataKey="revenue" fill="#6366f1" radius={[6, 6, 0, 0]} name="Revenue" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-slate-400 text-sm">No source revenue records available</div>
            )}
          </div>
        </div>

        {/* Sales Representative Performance */}
        <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm">
          <h3 className="text-base font-bold text-slate-900 mb-4">Revenue Concentration by Sales Representative</h3>
          <div className="overflow-x-auto max-h-64 overflow-y-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                  <th className="py-2.5 px-3">Sales Representative</th>
                  <th className="py-2.5 px-3">Revenue Share</th>
                  <th className="py-2.5 px-3 text-right">Pipeline Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {trends?.repPerformance?.map((rep, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="py-3 px-3 font-semibold text-slate-800">{rep.repName}</td>
                    <td className="py-3 px-3">
                      <div className="flex items-center space-x-2">
                        <div className="w-24 bg-slate-100 h-2 rounded-full overflow-hidden">
                          <div className="bg-indigo-600 h-full rounded-full" style={{ width: `${Math.min(100, rep.sharePercentage)}%` }}></div>
                        </div>
                        <span className="text-xs text-slate-500">{rep.sharePercentage}%</span>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right font-bold text-slate-900">${rep.revenue.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Forecast Accuracy History Section */}
      <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm">
        <h3 className="text-base font-bold text-slate-900 mb-4">Historical Forecast Accuracy Tracking</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                <th className="py-3 px-4">Generated Date</th>
                <th className="py-3 px-4">Forecast Period</th>
                <th className="py-3 px-4">Forecasted Revenue</th>
                <th className="py-3 px-4">Actual Revenue</th>
                <th className="py-3 px-4">Absolute Variance</th>
                <th className="py-3 px-4">Accuracy</th>
                <th className="py-3 px-4 text-right">Forecast Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {accuracy?.history?.map((hist, idx) => (
                <tr key={idx} className="hover:bg-slate-50">
                  <td className="py-3.5 px-4 text-slate-600">{new Date(hist.generatedAt).toLocaleDateString()}</td>
                  <td className="py-3.5 px-4 font-medium text-slate-800 capitalize">{hist.forecastPeriod.replace(/_/g, ' ')}</td>
                  <td className="py-3.5 px-4 font-semibold text-indigo-600">{formatCurrency(hist.forecastedRevenue)}</td>
                  <td className="py-3.5 px-4 font-semibold text-emerald-600">{formatCurrency(hist.actualRevenue)}</td>
                  <td className="py-3.5 px-4 text-slate-600">{formatCurrency(hist.variance)}</td>
                  <td className="py-3.5 px-4 font-semibold text-slate-700">{typeof hist.accuracyPercentage === 'number' ? `${hist.accuracyPercentage}%` : 'N/A'}</td>
                  <td className="py-3.5 px-4 text-right">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                      hist.forecastStatus === 'Completed' ? 'bg-emerald-50 text-emerald-700' :
                      hist.forecastStatus === 'In Progress' ? 'bg-blue-50 text-blue-700' : 'bg-amber-50 text-amber-700'
                    }`}>
                      {hist.forecastStatus}
                    </span>
                  </td>
                </tr>
              ))}
              {(!accuracy?.history || accuracy.history.length === 0) && (
                <tr>
                  <td colSpan="6" className="py-8 text-center text-slate-400 text-sm">
                    No historical snapshots generated yet. Click "Generate Forecast" to capture current snapshot.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
