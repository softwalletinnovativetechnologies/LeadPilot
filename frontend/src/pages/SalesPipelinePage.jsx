import React, { useState, useEffect } from 'react';
import { PageHeader } from '../components/CommonComponents';
import api from '../services/api';
import { 
  Kanban, DollarSign, TrendingUp, CheckCircle, XCircle, 
  Search, Filter, Settings, Calendar, User, Clock, 
  ChevronRight, ChevronLeft, Plus, AlertCircle, Edit3, ArrowRight
} from 'lucide-react';

export function SalesPipeline() {
  const [pipelineData, setPipelineData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');
  
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRep, setSelectedRep] = useState('');
  const [selectedPriority, setSelectedPriority] = useState('');
  const [salesReps, setSalesReps] = useState([]);

  const [selectedDeal, setSelectedDeal] = useState(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);
  const [isReasonModalOpen, setIsReasonModalOpen] = useState(false);
  const [pendingMove, setPendingMove] = useState(null);
  const [reasonText, setReasonText] = useState('');

  const [editDealValue, setEditDealValue] = useState(0);
  const [editProbability, setEditProbability] = useState(10);
  const [editClosingDate, setEditClosingDate] = useState('');
  const [editNotes, setEditNotes] = useState('');

  const [configStages, setConfigStages] = useState([]);
  const [mobileActiveStage, setMobileActiveStage] = useState('new');

  const fetchPipeline = async () => {
    try {
      setLoading(true);
      const params = {};
      if (searchQuery) params.search = searchQuery;
      if (selectedRep) params.salesRep = selectedRep;
      if (selectedPriority) params.priority = selectedPriority;

      const res = await api.get('/pipeline', { params });
      if (res.data.success) {
        setPipelineData(res.data.data);
        setConfigStages(res.data.data.stages || []);
      }
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Failed to load sales pipeline');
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
    } catch (err) {
      console.error('Failed to load sales representatives', err);
    }
  };

  useEffect(() => {
    fetchPipeline();
    fetchSalesReps();
  }, [searchQuery, selectedRep, selectedPriority]);

  const handleDragStart = (e, dealId) => {
    e.dataTransfer.setData('text/plain', dealId);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = async (e, targetStageKey) => {
    e.preventDefault();
    const dealId = e.dataTransfer.getData('text/plain');
    if (!dealId) return;

    if (targetStageKey === 'won' || targetStageKey === 'lost') {
      setPendingMove({ dealId, targetStage: targetStageKey });
      setReasonText('');
      setIsReasonModalOpen(true);
      return;
    }

    await executeStageMove(dealId, targetStageKey);
  };

  const executeStageMove = async (dealId, targetStageKey, reason = '') => {
    try {
      setError(null);
      const payload = { stage: targetStageKey };
      if (targetStageKey === 'won') payload.wonReason = reason || 'Deal successfully closed won';
      if (targetStageKey === 'lost') payload.lostReason = reason || 'Deal closed lost';

      const res = await api.put(`/pipeline/leads/${dealId}/stage`, payload);
      if (res.data.success) {
        setSuccessMsg(res.data.message);
        setTimeout(() => setSuccessMsg(''), 4000);
        fetchPipeline();
      }
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Failed to move deal stage');
    }
  };

  const handleReasonSubmit = async () => {
    if (!pendingMove) return;
    await executeStageMove(pendingMove.dealId, pendingMove.targetStage, reasonText);
    setIsReasonModalOpen(false);
    setPendingMove(null);
    setReasonText('');
  };

  const openDealDetails = (deal) => {
    setSelectedDeal(deal);
    setEditDealValue(deal.expectedDealValue || deal.value || 0);
    setEditProbability(deal.probability !== undefined ? deal.probability : 10);
    setEditClosingDate(deal.expectedClosingDate ? deal.expectedClosingDate.substring(0, 10) : '');
    setEditNotes('');
    setIsDetailsModalOpen(true);
  };

  const handleSaveDealDetails = async () => {
    if (!selectedDeal) return;
    try {
      const payload = {
        expectedDealValue: Number(editDealValue),
        probability: Number(editProbability),
        expectedClosingDate: editClosingDate ? new Date(editClosingDate) : null
      };
      if (editNotes.trim()) {
        payload.initialNote = editNotes.trim();
      }

      const res = await api.put(`/leads/${selectedDeal._id}`, payload);
      if (res.data.success) {
        setSuccessMsg('Deal details updated successfully');
        setTimeout(() => setSuccessMsg(''), 4000);
        setIsDetailsModalOpen(false);
        fetchPipeline();
      }
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Failed to update deal details');
    }
  };

  const handleSavePipelineConfig = async () => {
    try {
      const res = await api.put('/pipeline/config', { stages: configStages });
      if (res.data.success) {
        setSuccessMsg('Pipeline configuration updated successfully');
        setTimeout(() => setSuccessMsg(''), 4000);
        setIsConfigModalOpen(false);
        fetchPipeline();
      }
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Failed to update pipeline configuration');
    }
  };

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(val || 0);
  };

  const metrics = pipelineData?.metrics || {
    totalPipelineValue: 0,
    wonRevenue: 0,
    lostDealValue: 0,
    weightedPipelineValue: 0,
    expectedRevenue: 0,
    conversionRate: 0,
    totalDeals: 0
  };

  const stages = pipelineData?.stages || [];

  return (
    <div className="space-y-6">
      <PageHeader 
        title="Sales Pipeline & Deal Management" 
        description="Interactive Kanban sales pipeline with revenue summaries, drag-and-drop movement, and deal probability tracking."
        actionButton={
          <div className="flex items-center space-x-3">
            <button 
              onClick={() => setIsConfigModalOpen(true)}
              className="flex items-center space-x-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 px-4 py-2 rounded-lg text-sm font-semibold shadow-sm transition-colors"
            >
              <Settings size={16} />
              <span>Configure Stages</span>
            </button>
          </div>
        }
      />

      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-sm flex items-center space-x-2 shadow-sm">
          <CheckCircle size={18} className="text-emerald-600 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 rounded-xl text-sm flex items-center space-x-2 shadow-sm">
          <AlertCircle size={18} className="text-rose-600 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
        <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Pipeline</p>
          <p className="text-xl font-extrabold text-slate-900 mt-1">{formatCurrency(metrics.totalPipelineValue)}</p>
          <span className="text-xs text-indigo-600 font-medium mt-1 inline-block">{metrics.totalDeals} active/closed deals</span>
        </div>

        <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Won Revenue</p>
          <p className="text-xl font-extrabold text-emerald-600 mt-1">{formatCurrency(metrics.wonRevenue)}</p>
          <span className="text-xs text-emerald-600 font-medium mt-1 inline-block">Closed won deals</span>
        </div>

        <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Weighted Pipeline</p>
          <p className="text-xl font-extrabold text-indigo-600 mt-1">{formatCurrency(metrics.weightedPipelineValue)}</p>
          <span className="text-xs text-slate-500 font-medium mt-1 inline-block">Value × Probability</span>
        </div>

        <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Expected Revenue</p>
          <p className="text-xl font-extrabold text-purple-600 mt-1">{formatCurrency(metrics.expectedRevenue)}</p>
          <span className="text-xs text-purple-600 font-medium mt-1 inline-block">Won + Weighted</span>
        </div>

        <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Conversion Rate</p>
          <p className="text-xl font-extrabold text-blue-600 mt-1">{metrics.conversionRate}%</p>
          <span className="text-xs text-blue-600 font-medium mt-1 inline-block">Won / Total deals</span>
        </div>

        <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Lost Deal Value</p>
          <p className="text-xl font-extrabold text-rose-600 mt-1">{formatCurrency(metrics.lostDealValue)}</p>
          <span className="text-xs text-rose-600 font-medium mt-1 inline-block">Closed lost deals</span>
        </div>
      </div>

      <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-2.5 text-slate-400" size={18} />
          <input 
            type="text" 
            placeholder="Search deals by name, company, email..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="flex items-center space-x-3 w-full md:w-auto justify-end">
          <div className="flex items-center space-x-2">
            <Filter size={16} className="text-slate-500" />
            <select
              value={selectedRep}
              onChange={(e) => setSelectedRep(e.target.value)}
              className="border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">All Sales Reps</option>
              {salesReps.map(rep => (
                <option key={rep._id || rep.id} value={rep._id || rep.id}>{rep.name}</option>
              ))}
            </select>
          </div>

          <select
            value={selectedPriority}
            onChange={(e) => setSelectedPriority(e.target.value)}
            className="border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">All Priorities</option>
            <option value="low">Low Priority</option>
            <option value="medium">Medium Priority</option>
            <option value="high">High Priority</option>
            <option value="urgent">Urgent Priority</option>
          </select>
        </div>
      </div>

      <div className="block lg:hidden overflow-x-auto pb-2 flex space-x-2">
        {stages.map(stage => (
          <button
            key={stage.key}
            onClick={() => setMobileActiveStage(stage.key)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors ${mobileActiveStage === stage.key ? 'bg-indigo-600 text-white shadow-sm' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
          >
            {stage.label} ({stage.count})
          </button>
        ))}
      </div>

      {loading ? (
        <div className="bg-white rounded-xl p-16 text-center border border-slate-200 shadow-sm">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="text-sm text-slate-500 mt-3">Loading sales pipeline...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-7 gap-4 items-start overflow-x-auto pb-6">
          {stages.map((stage) => {
            const isMobileVisible = mobileActiveStage === stage.key;
            return (
              <div 
                key={stage.key} 
                onDragOver={handleDragOver}
                onDrop={(e) => handleDrop(e, stage.key)}
                className={`bg-slate-50 rounded-xl p-3 border border-slate-200 min-h-[550px] flex flex-col ${isMobileVisible ? 'flex' : 'hidden lg:flex'}`}
              >
                <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-200">
                  <div className="flex items-center space-x-2">
                    <span className="w-3 h-3 rounded-full bg-indigo-500"></span>
                    <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider">{stage.label}</h4>
                  </div>
                  <span className="w-5 h-5 bg-white rounded-full flex items-center justify-center text-xs font-bold text-slate-700 shadow-sm border border-slate-200">
                    {stage.count}
                  </span>
                </div>

                <div className="text-xs text-slate-500 mb-3 font-medium flex justify-between">
                  <span>Val: {formatCurrency(stage.totalValue)}</span>
                  <span>Prob: {stage.probability}%</span>
                </div>

                <div className="space-y-3 flex-1 overflow-y-auto pr-1">
                  {stage.leads && stage.leads.length > 0 ? (
                    stage.leads.map((deal) => {
                      const dealValue = deal.expectedDealValue || deal.value || 0;
                      const priorityColor = 
                        deal.priority === 'urgent' ? 'bg-rose-100 text-rose-800 border-rose-200' :
                        deal.priority === 'high' ? 'bg-amber-100 text-amber-800 border-amber-200' :
                        deal.priority === 'medium' ? 'bg-blue-100 text-blue-800 border-blue-200' : 'bg-slate-100 text-slate-700 border-slate-200';

                      const assignedUser = deal.assignedSalesRepresentative || deal.assignedTo;

                      return (
                        <div
                          key={deal._id}
                          draggable
                          onDragStart={(e) => handleDragStart(e, deal._id)}
                          onClick={() => openDealDetails(deal)}
                          className="bg-white rounded-xl p-3.5 shadow-sm border border-slate-200 hover:shadow-md hover:border-indigo-300 transition-all cursor-pointer group relative"
                        >
                          <div className="flex items-start justify-between mb-1.5">
                            <span className="text-xs font-bold text-indigo-600 truncate max-w-[150px]">
                              {deal.companyName || deal.company || 'Direct Deal'}
                            </span>
                            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${priorityColor}`}>
                              {deal.priority || 'medium'}
                            </span>
                          </div>

                          <h5 className="font-semibold text-slate-900 text-sm mb-2 group-hover:text-indigo-600 transition-colors">
                            {deal.name}
                          </h5>

                          <div className="flex items-center justify-between text-xs text-slate-600 pt-2 border-t border-slate-100 mt-2">
                            <span className="font-bold text-slate-900">{formatCurrency(dealValue)}</span>
                            <span className="text-slate-500 font-medium">{deal.probability ?? stage.probability}% prob</span>
                          </div>

                          {deal.expectedClosingDate && (
                            <div className="flex items-center space-x-1 text-[11px] text-slate-500 mt-2">
                              <Calendar size={12} />
                              <span>Close: {new Date(deal.expectedClosingDate).toLocaleDateString()}</span>
                            </div>
                          )}

                          <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-100">
                            <div className="flex items-center space-x-1.5">
                              <div className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-[10px] font-bold">
                                {assignedUser?.name ? assignedUser.name.charAt(0).toUpperCase() : 'U'}
                              </div>
                              <span className="text-[11px] text-slate-600 truncate max-w-[90px]">
                                {assignedUser?.name ? assignedUser.name.split(' ')[0] : 'Unassigned'}
                              </span>
                            </div>

                            <Edit3 size={14} className="text-slate-400 group-hover:text-indigo-600 transition-colors" />
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="h-32 border-2 border-dashed border-slate-200 rounded-xl flex items-center justify-center text-center p-4">
                      <p className="text-xs text-slate-400 font-medium">Drag deals here or move them from another stage</p>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {isDetailsModalOpen && selectedDeal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-6">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{selectedDeal.name}</h3>
                <p className="text-xs text-slate-500">{selectedDeal.companyName || selectedDeal.company || 'Enterprise Deal'}</p>
              </div>
              <button onClick={() => setIsDetailsModalOpen(false)} className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold">✕</button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Expected Deal Value ($)</label>
                <input type="number" value={editDealValue} onChange={(e) => setEditDealValue(e.target.value)} className="w-full px-4 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Deal Probability (%)</label>
                <input type="number" min="0" max="100" value={editProbability} onChange={(e) => setEditProbability(e.target.value)} className="w-full px-4 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Expected Closing Date</label>
                <input type="date" value={editClosingDate} onChange={(e) => setEditClosingDate(e.target.value)} className="w-full px-4 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Current Pipeline Stage</label>
                <input type="text" disabled value={selectedDeal.leadStatus?.toUpperCase()} className="w-full px-4 py-2 border border-slate-200 bg-slate-100 rounded-lg text-sm text-slate-600 font-semibold" />
              </div>
            </div>

            <div className="mb-6">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Add Note / Update Record</label>
              <textarea rows="3" placeholder="Type follow-up notes..." value={editNotes} onChange={(e) => setEditNotes(e.target.value)} className="w-full p-3 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500" />
            </div>

            <div className="mb-6">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3">Pipeline Audit History</h4>
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 max-h-40 overflow-y-auto space-y-2">
                {selectedDeal.activityHistory?.length > 0 ? selectedDeal.activityHistory.map((act, i) => (
                  <div key={i} className="text-xs text-slate-700 flex items-start space-x-2">
                    <Clock size={14} className="text-indigo-600 mt-0.5 flex-shrink-0" />
                    <div><span className="font-semibold text-slate-900">{act.action}:</span> {act.details}<span className="text-[10px] text-slate-400 block">{new Date(act.timestamp).toLocaleString()}</span></div>
                  </div>
                )) : <p className="text-xs text-slate-500">No activity recorded yet.</p>}
              </div>
            </div>

            <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-200">
              <button onClick={() => setIsDetailsModalOpen(false)} className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
              <button onClick={handleSaveDealDetails} className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-semibold shadow-sm">Save Deal Updates</button>
            </div>
          </div>
        </div>
      )}

      {isReasonModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="text-lg font-bold text-slate-900 mb-2">
              {pendingMove?.targetStage === 'won' ? '🎉 Close Deal as Won' : '❌ Close Deal as Lost'}
            </h3>
            <p className="text-sm text-slate-600 mb-4">
              Please provide the {pendingMove?.targetStage === 'won' ? 'won reason' : 'lost reason'} for this deal:
            </p>
            <textarea 
              rows="3"
              placeholder={pendingMove?.targetStage === 'won' ? 'e.g. Superior product features & competitive pricing' : 'e.g. Budget constraints / chose competitor'}
              value={reasonText}
              onChange={(e) => setReasonText(e.target.value)}
              className="w-full p-3 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 mb-6"
            />
            <div className="flex items-center justify-end space-x-3">
              <button onClick={() => setIsReasonModalOpen(false)} className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
              <button onClick={handleReasonSubmit} className={`px-5 py-2 text-white rounded-lg text-sm font-semibold shadow-sm ${pendingMove?.targetStage === 'won' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'}`}>Confirm Closing</button>
            </div>
          </div>
        </div>
      )}

      {isConfigModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-6">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Configure Pipeline Stages</h3>
                <p className="text-xs text-slate-500">Customize stage names and default deal probabilities (%)</p>
              </div>
              <button onClick={() => setIsConfigModalOpen(false)} className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold">✕</button>
            </div>

            <div className="space-y-4 mb-6">
              {configStages.map((stage, index) => (
                <div key={stage.key} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase">Stage Label</label>
                    <input 
                      type="text"
                      value={stage.label}
                      onChange={(e) => {
                        const updated = [...configStages];
                        updated[index].label = e.target.value;
                        setConfigStages(updated);
                      }}
                      className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-sm font-semibold bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase">Probability (%)</label>
                    <input 
                      type="number"
                      min="0"
                      max="100"
                      value={stage.probability}
                      onChange={(e) => {
                        const updated = [...configStages];
                        updated[index].probability = Number(e.target.value);
                        setConfigStages(updated);
                      }}
                      className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-sm font-semibold bg-white"
                    />
                  </div>
                  <div className="flex items-center pt-4">
                    <span className="text-xs text-slate-500 font-medium">Key: <code className="bg-slate-200 px-1.5 py-0.5 rounded text-slate-700">{stage.key}</code></span>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-200">
              <button onClick={() => setIsConfigModalOpen(false)} className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
              <button onClick={handleSavePipelineConfig} className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-semibold shadow-sm">Save Configuration</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
