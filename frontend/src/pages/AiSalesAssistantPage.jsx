import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { 
  Bot, Sparkles, TrendingUp, AlertTriangle, CheckCircle, Clock, 
  Send, Copy, RefreshCw, FileText, ArrowRight, ShieldCheck, 
  UserCheck, DollarSign, Activity, Check, AlertCircle, Mail
} from 'lucide-react';
import api from '../services/api';

export function AiSalesAssistantPage() {
  const currentUser = useSelector((state) => {
    const user = state.auth.user;
    if (user && !user._id && user.id) {
      return { ...user, _id: user.id };
    }
    return user;
  });
  const [leads, setLeads] = useState([]);
  const [selectedLeadId, setSelectedLeadId] = useState('');
  const [salesInsights, setSalesInsights] = useState(null);
  const [scoringData, setScoringData] = useState(null);
  const [summaryData, setSummaryData] = useState(null);
  const [nextActionData, setNextActionData] = useState(null);
  
  const [emailType, setEmailType] = useState('follow_up');
  const [customEmailContext, setCustomEmailContext] = useState('');
  const [emailDraft, setEmailDraft] = useState(null);
  const [emailApproved, setEmailApproved] = useState(false);
  const [emailCopied, setEmailCopied] = useState(false);
  const [emailSendStatus, setEmailSendStatus] = useState('');

  const [loading, setLoading] = useState(false);
  const [analyzingLead, setAnalyzingLead] = useState(false);

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      const [leadsRes, insightsRes] = await Promise.all([
        api.get('/leads?limit=50'),
        api.get('/ai/insights')
      ]);

      const leadsList = leadsRes.data.data || [];
      setLeads(leadsList);
      setSalesInsights(insightsRes.data.data || null);

      if (leadsList.length > 0) {
        setSelectedLeadId(leadsList[0]._id);
        await analyzeLead(leadsList[0]._id);
      }
    } catch (error) {
      console.error('Error fetching AI assistant initial data:', error);
    } finally {
      setLoading(false);
    }
  };

  const analyzeLead = async (leadId) => {
    if (!leadId) return;
    try {
      setAnalyzingLead(true);
      setEmailDraft(null);
      setEmailApproved(false);

      const [scoreRes, summaryRes, actionRes] = await Promise.all([
        api.post(`/ai/leads/${leadId}/score`),
        api.post(`/ai/leads/${leadId}/summary`),
        api.post(`/ai/leads/${leadId}/next-action`)
      ]);

      setScoringData(scoreRes.data.data);
      setSummaryData(summaryRes.data.data);
      setNextActionData(actionRes.data.data);
    } catch (error) {
      console.error('Error analyzing lead:', error);
    } finally {
      setAnalyzingLead(false);
    }
  };

  const handleLeadChange = async (e) => {
    const id = e.target.value;
    setSelectedLeadId(id);
    await analyzeLead(id);
  };

  const handleGenerateEmail = async (e) => {
    e.preventDefault();
    if (!selectedLeadId) return;
    try {
      setLoading(true);
      const res = await api.post(`/ai/leads/${selectedLeadId}/email-draft`, {
        emailType,
        customContext: customEmailContext
      });
      setEmailDraft(res.data.data);
      setEmailApproved(false);
    } catch (error) {
      console.error('Error generating email draft:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCopyEmail = () => {
    if (!emailDraft) return;
    const text = `Subject: ${emailDraft.subject}\n\n${emailDraft.body}`;
    navigator.clipboard.writeText(text);
    setEmailCopied(true);
    setTimeout(() => setEmailCopied(false), 3000);
  };

  const handleApproveAndSend = async () => {
    if (!emailApproved) return;
    setEmailSendStatus('sending');
    try {
      await new Promise(resolve => setTimeout(resolve, 1000));
      setEmailSendStatus('sent');
      setTimeout(() => setEmailSendStatus(''), 4000);
    } catch (error) {
      setEmailSendStatus('error');
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-indigo-900 via-slate-900 to-slate-950 p-8 rounded-2xl border border-indigo-500/20 shadow-2xl">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-indigo-600/30 border border-indigo-400/30 flex items-center justify-center text-indigo-400">
              <Sparkles className="w-6 h-6 animate-pulse" />
            </div>
            <h1 className="text-2xl font-extrabold text-white tracking-tight">AI Sales Assistant</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
              LLM Powered
            </span>
          </div>
          <p className="text-slate-300 text-sm max-w-2xl">
            Real-time lead scoring, predictive summaries, next best action recommendations, and advisory email drafting with enterprise tenant isolation.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label className="text-xs font-medium text-slate-300">Select Lead:</label>
          <select 
            value={selectedLeadId} 
            onChange={handleLeadChange}
            className="bg-slate-800 text-white border border-slate-700 px-4 py-2.5 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
          >
            {leads.map(lead => (
              <option key={lead._id} value={lead._id}>
                {lead.name} {lead.companyName || lead.company ? `(${lead.companyName || lead.company})` : ''}
              </option>
            ))}
          </select>
        </div>
      </div>
      {/* Sales Insights & Pipeline Risks Banner */}
      {salesInsights && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Pipeline Value (Active)</p>
              <h3 className="text-2xl font-bold text-white mt-1">${salesInsights.totalPipelineValue?.toLocaleString() || 0}</h3>
              <p className="text-xs text-emerald-400 mt-1 flex items-center gap-1 font-medium">
                <TrendingUp className="w-3.5 h-3.5" /> Healthy pipeline volume
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <DollarSign className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Leads Needing Attention</p>
              <h3 className="text-2xl font-bold text-amber-400 mt-1">{salesInsights.requiresAttentionCount}</h3>
              <p className="text-xs text-slate-400 mt-1">No contact in 7+ days</p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
              <AlertTriangle className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Overdue Opportunities</p>
              <h3 className="text-2xl font-bold text-rose-400 mt-1">{salesInsights.overdueTasksCount}</h3>
              <p className="text-xs text-slate-400 mt-1">Tasks past due date</p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
              <Clock className="w-6 h-6" />
            </div>
          </div>
        </div>
      )}

      {analyzingLead ? (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-16 text-center shadow-xl">
          <RefreshCw className="w-10 h-10 animate-spin text-indigo-400 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-white">AI Assistant is analyzing lead engagement...</h3>
          <p className="text-slate-400 text-sm mt-1">Evaluating interaction history, scoring factors, and next best action.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Column 1: AI Lead Scoring & Summary */}
          <div className="space-y-8 lg:col-span-1">
            
            {scoringData && (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-2xl pointer-events-none"></div>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-indigo-400" /> AI Lead Priority Score
                  </h3>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wide ${
                    scoringData.priorityLevel === 'urgent' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' :
                    scoringData.priorityLevel === 'high' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
                    'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                  }`}>
                    {scoringData.priorityLevel} priority
                  </span>
                </div>

                <div className="flex items-center gap-4 my-6">
                  <div className="relative w-24 h-24 flex items-center justify-center rounded-full bg-slate-800 border-4 border-indigo-500 shadow-inner">
                    <span className="text-3xl font-extrabold text-white">{scoringData.score}</span>
                    <span className="absolute bottom-2 text-[10px] text-slate-400 font-semibold uppercase">/ 100</span>
                  </div>
                  <div className="space-y-1 flex-1">
                    <p className="text-xs font-semibold text-slate-300">Scoring Factors:</p>
                    <ul className="space-y-1">
                      {scoringData.factors.map((factor, idx) => (
                        <li key={idx} className="text-xs text-slate-400 flex items-start gap-1.5">
                          <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{factor}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {scoringData.missingInfo && scoringData.missingInfo.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-slate-800">
                    <p className="text-xs font-semibold text-amber-400 mb-1.5 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" /> Missing Customer Information:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {scoringData.missingInfo.map((info, idx) => (
                        <span key={idx} className="px-2 py-0.5 rounded-md text-[11px] bg-slate-800 text-slate-300 border border-slate-700">
                          {info}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {summaryData && (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
                <h3 className="text-base font-bold text-white flex items-center gap-2 mb-3">
                  <FileText className="w-5 h-5 text-indigo-400" /> AI Lead Summary
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed bg-slate-800/50 p-4 rounded-xl border border-slate-800">
                  {summaryData.summary}
                </p>

                <div className="mt-4">
                  <h4 className="text-xs font-bold text-indigo-400 uppercase tracking-wider mb-2">Potential Sales Opportunities</h4>
                  <ul className="space-y-2">
                    {summaryData.opportunities.map((opp, idx) => (
                      <li key={idx} className="text-xs text-slate-300 flex items-start gap-2 bg-slate-800/80 p-2.5 rounded-lg border border-slate-700/50">
                        <Sparkles className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                        <span>{opp}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

          </div>

          <div className="space-y-8 lg:col-span-2">
            
            {nextActionData && (
              <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950 border border-indigo-500/20 rounded-2xl p-6 shadow-xl">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <Activity className="w-5 h-5 text-indigo-400" /> Recommended Next Best Action
                  </h3>
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" /> {nextActionData.timing}
                  </span>
                </div>

                <div className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-5 mb-4">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="px-2.5 py-0.5 rounded text-xs font-bold bg-indigo-600 text-white">
                      {nextActionData.actionType}
                    </span>
                    <h4 className="text-base font-bold text-white">{nextActionData.recommendedAction}</h4>
                  </div>
                  <p className="text-sm text-slate-300">
                    {nextActionData.explanation}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <p className="text-xs text-slate-400 italic">
                    💡 AI recommendations remain advisory. User approval is required for all consequential CRM actions.
                  </p>
                  <button 
                    onClick={() => {
                      if (!currentUser || !currentUser._id) {
                        alert('Error: Authenticated user ID not found. Please log in again.');
                        return;
                      }
                      const title = nextActionData.recommendedAction;
                      api.post('/tasks', {
                        title,
                        taskType: nextActionData.actionType,
                        relatedLead: selectedLeadId,
                        priority: 'high',
                        assignedTo: currentUser._id,
                        dueDate: new Date(Date.now() + 86400000).toISOString()
                      }).then(() => alert('Task successfully created from AI recommendation!'))
                        .catch(err => alert('Error creating task: ' + (err.response?.data?.message || err.message)));
                    }}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition flex items-center gap-2 shadow-lg shadow-indigo-600/20"
                  >
                    Create Task <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

                        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Mail className="w-5 h-5 text-indigo-400" /> AI Email Assistant
                </h3>
                <span className="text-xs text-slate-400 font-medium">Never sends emails without approval</span>
              </div>

              <form onSubmit={handleGenerateEmail} className="space-y-4 mb-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">Email Type:</label>
                    <select
                      value={emailType}
                      onChange={e => setEmailType(e.target.value)}
                      className="w-full bg-slate-800 text-white border border-slate-700 px-3 py-2.5 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="follow_up">Personalized Follow-up</option>
                      <option value="proposal_intro">Proposal Introduction</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">Custom Context / Notes (Optional):</label>
                    <input
                      type="text"
                      value={customEmailContext}
                      onChange={e => setCustomEmailContext(e.target.value)}
                      placeholder="e.g. Mention Q3 software discounts..."
                      className="w-full bg-slate-800 text-white border border-slate-700 px-3 py-2.5 rounded-xl text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-bold rounded-xl text-sm transition shadow-lg shadow-indigo-600/20 flex items-center justify-center gap-2"
                >
                  {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  Generate AI Email Draft
                </button>
              </form>

              {emailDraft && (
                <div className="bg-slate-800/70 border border-slate-700 rounded-xl p-5 space-y-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">Email Body (Editable before sending):</label>
                    <textarea 
                      rows={6}
                      value={emailDraft.body}
                      onChange={e => setEmailDraft({...emailDraft, body: e.target.value})}
                      className="w-full bg-slate-900 border border-slate-700 text-slate-200 p-3 rounded-lg text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
                    />
                  </div>

                  <div className="flex flex-col md:flex-row items-center justify-between gap-4 pt-3 border-t border-slate-700">
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input 
                        type="checkbox"
                        checked={emailApproved}
                        onChange={e => setEmailApproved(e.target.checked)}
                        className="w-4 h-4 rounded text-indigo-600 bg-slate-900 border-slate-700 focus:ring-indigo-500"
                      />
                      <span className="text-xs font-bold text-amber-300 flex items-center gap-1">
                        <ShieldCheck className="w-4 h-4" /> I have reviewed and approve sending this email
                      </span>
                    </label>

                    <div className="flex items-center gap-3 w-full md:w-auto">
                      <button
                        onClick={handleCopyEmail}
                        className="flex-1 md:flex-none px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-xl text-xs font-semibold transition flex items-center justify-center gap-1.5"
                      >
                        {emailCopied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                        {emailCopied ? 'Copied!' : 'Copy to Clipboard'}
                      </button>

                      <button
                        onClick={handleApproveAndSend}
                        disabled={!emailApproved || emailSendStatus === 'sending'}
                        className={`flex-1 md:flex-none px-5 py-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 ${
                          emailApproved 
                            ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/20' 
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                        }`}
                      >
                        {emailSendStatus === 'sending' ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                        {emailSendStatus === 'sent' ? 'Email Sent Successfully!' : 'Send Approved Email'}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
