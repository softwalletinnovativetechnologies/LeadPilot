import React, { useState, useEffect, useCallback } from 'react';
import ReactFlow, {
  addEdge, Background, Controls, MiniMap,
  useNodesState, useEdgesState, Handle, Position
} from 'reactflow';
import 'reactflow/dist/style.css';
import {
  GitBranch, Play, Plus, Trash2, Edit3, CheckCircle2, XCircle, AlertCircle,
  Clock, ArrowRight, Settings, Users, Sparkles, Filter, CheckSquare, RefreshCw,
  Search, ShieldAlert, ChevronRight, X, Layers, Zap
} from 'lucide-react';
import api from '../services/api';

const TriggerNode = ({ data }) => (
  <div className="bg-indigo-600 text-white px-4 py-3 rounded-xl shadow-lg border-2 border-indigo-400 w-64">
    <div className="flex items-center space-x-2 mb-1">
      <Zap size={16} className="text-amber-300" />
      <span className="text-xs font-bold uppercase tracking-wider text-indigo-200">Trigger</span>
    </div>
    <div className="font-bold text-sm">{data.label || 'Workflow Trigger'}</div>
    <div className="text-xs text-indigo-100 mt-1 font-mono bg-indigo-700/60 px-2 py-0.5 rounded">
      {data.triggerType || 'LEAD_CREATED'}
    </div>
    <Handle type="source" position={Position.Bottom} className="w-3 h-3 bg-indigo-300 border-2 border-indigo-600" />
  </div>
);

const ActionNode = ({ data }) => (
  <div className="bg-white text-slate-800 px-4 py-3 rounded-xl shadow-lg border-2 border-slate-200 w-64 hover:border-indigo-500 transition-colors">
    <Handle type="target" position={Position.Top} className="w-3 h-3 bg-slate-400 border-2 border-white" />
    <div className="flex items-center space-x-2 mb-1">
      <Layers size={16} className="text-indigo-600" />
      <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">Action</span>
    </div>
    <div className="font-bold text-sm text-slate-900">{data.label || 'Perform Action'}</div>
    <div className="text-xs text-slate-500 mt-1 font-mono bg-slate-100 px-2 py-0.5 rounded truncate">
      {data.actionType || 'assign_lead'}
    </div>
    <Handle type="source" position={Position.Bottom} className="w-3 h-3 bg-indigo-600 border-2 border-white" />
  </div>
);

const ConditionNode = ({ data }) => (
  <div className="bg-amber-50 text-slate-900 px-4 py-3 rounded-xl shadow-lg border-2 border-amber-300 w-64">
    <Handle type="target" position={Position.Top} className="w-3 h-3 bg-amber-400 border-2 border-white" />
    <div className="flex items-center space-x-2 mb-1">
      <Filter size={16} className="text-amber-600" />
      <span className="text-xs font-bold uppercase tracking-wider text-amber-700">Condition</span>
    </div>
    <div className="font-bold text-sm">{data.label || 'Evaluate Rule'}</div>
    <div className="text-xs text-amber-800 mt-1 font-mono bg-amber-100 px-2 py-0.5 rounded">
      {data.config?.field ? `${data.config.field} ${data.config.operator} ${data.config.value || ''}` : 'Rule'}
    </div>
    <Handle type="source" position={Position.Bottom} id="true" style={{ left: '30%' }} className="w-3 h-3 bg-emerald-600 border-2 border-white" />
    <Handle type="source" position={Position.Bottom} id="false" style={{ left: '70%' }} className="w-3 h-3 bg-rose-600 border-2 border-white" />
  </div>
);

const nodeTypes = { trigger: TriggerNode, action: ActionNode, condition: ConditionNode };

export function WorkflowAutomationPage() {
  const [workflows, setWorkflows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedWorkflow, setSelectedWorkflow] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [workflowName, setWorkflowName] = useState('');
  const [workflowDesc, setWorkflowDesc] = useState('');
  const [triggerType, setTriggerType] = useState('LEAD_CREATED');
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [selectedNode, setSelectedNode] = useState(null);

  const [executions, setExecutions] = useState([]);
  const [selectedExecution, setSelectedExecution] = useState(null);

  useEffect(() => { fetchWorkflows(); }, []);

  const fetchWorkflows = async () => {
    try {
      setLoading(true);
      const res = await api.get('/workflows');
      if (res.data.success) setWorkflows(res.data.data);
    } catch (err) {
      setErrorMsg('Failed to load workflows. (Dashboard is still operational)');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateNewWorkflow = () => {
    setSelectedWorkflow(null);
    setWorkflowName('New Sales Automation Workflow');
    setWorkflowDesc('Automates lead management and follow-up activities');
    setTriggerType('LEAD_CREATED');
    setNodes([
      { id: 'node_trigger', type: 'trigger', position: { x: 250, y: 50 }, data: { category: 'trigger', triggerType: 'LEAD_CREATED', label: 'Lead Created' } },
      { id: 'node_condition', type: 'condition', position: { x: 250, y: 170 }, data: { category: 'condition', label: 'Lead Score > 50', config: { field: 'leadScore', operator: 'greater_than', value: 50 } } },
      { id: 'node_action_1', type: 'action', position: { x: 150, y: 310 }, data: { category: 'action', actionType: 'assign_lead', label: 'Assign Lead', config: { userId: 'auto_round_robin' } } },
      { id: 'node_action_2', type: 'action', position: { x: 150, y: 430 }, data: { category: 'action', actionType: 'create_task', label: 'Create Follow-up Task', config: { taskTitle: 'Initial Outreach Call', dueDays: 1 } } }
    ]);
    setEdges([
      { id: 'e_trigger_cond', source: 'node_trigger', target: 'node_condition' },
      { id: 'e_cond_true', source: 'node_condition', sourceHandle: 'true', target: 'node_action_1' },
      { id: 'e_action_1_2', source: 'node_action_1', target: 'node_action_2' }
    ]);
    setSelectedNode(null);
    setActiveTab('editor');
  };

  const handleEditWorkflow = (wf) => {
    setSelectedWorkflow(wf);
    setWorkflowName(wf.name);
    setWorkflowDesc(wf.description || '');
    setTriggerType(wf.triggerType || 'LEAD_CREATED');
    setNodes(wf.nodes || []);
    setEdges(wf.edges || []);
    setSelectedNode(null);
    setActiveTab('editor');
  };

  const handleSaveWorkflow = async () => {
    try {
      setErrorMsg('');
      const payload = { name: workflowName, description: workflowDesc, triggerType, nodes, edges, status: selectedWorkflow ? selectedWorkflow.status : 'DRAFT' };
      const res = selectedWorkflow ? await api.put(`/workflows/${selectedWorkflow._id}`, payload) : await api.post('/workflows', payload);
      if (res.data.success) {
        setSuccessMsg('Workflow saved successfully!');
        setSelectedWorkflow(res.data.data);
        fetchWorkflows();
        setTimeout(() => setSuccessMsg(''), 4000);
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || err.response?.data?.errors?.join(', ') || 'Failed to save workflow.');
    }
  };

  const handleActivateWorkflow = async (id) => {
    try {
      const res = await api.post(`/workflows/${id}/activate`);
      if (res.data.success) {
        setSuccessMsg('Workflow activated!');
        fetchWorkflows();
        if (selectedWorkflow?._id === id) setSelectedWorkflow(res.data.data);
        setTimeout(() => setSuccessMsg(''), 4000);
      }
    } catch (err) { setErrorMsg(err.response?.data?.message || 'Activation failed.'); }
  };

  const handleDeactivateWorkflow = async (id) => {
    try {
      const res = await api.post(`/workflows/${id}/deactivate`);
      if (res.data.success) {
        setSuccessMsg('Workflow paused.');
        fetchWorkflows();
        if (selectedWorkflow?._id === id) setSelectedWorkflow(res.data.data);
        setTimeout(() => setSuccessMsg(''), 4000);
      }
    } catch (err) { setErrorMsg('Failed to pause workflow.'); }
  };

  const handleDeleteWorkflow = async (id) => {
    if (!window.confirm('Delete this workflow?')) return;
    try {
      await api.delete(`/workflows/${id}`);
      setSuccessMsg('Workflow deleted.');
      fetchWorkflows();
      if (activeTab === 'editor') setActiveTab('dashboard');
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) { setErrorMsg('Delete failed.'); }
  };

  const handleTestWorkflow = async (id) => {
    try {
      setSuccessMsg('Running test execution...');
      const res = await api.post(`/workflows/${id}/test`);
      if (res.data.success) {
        setSuccessMsg('Test execution completed!');
        fetchWorkflows();
        setTimeout(() => setSuccessMsg(''), 4000);
      }
    } catch (err) { setErrorMsg(err.response?.data?.message || 'Test failed.'); }
  };

  const handleViewExecutions = async (wf) => {
    setSelectedWorkflow(wf);
    try {
      const res = await api.get(`/workflows/${wf._id}/executions`);
      if (res.data.success) { setExecutions(res.data.data); setActiveTab('history'); }
    } catch (err) { setErrorMsg('Failed to load history.'); }
  };

  const handleViewExecutionDetail = async (executionId) => {
    try {
      const res = await api.get(`/workflows/executions/${executionId}`);
      if (res.data.success) { setSelectedExecution(res.data.data); setActiveTab('detail'); }
    } catch (err) { setErrorMsg('Failed to load execution detail.'); }
  };

  const handleRetryExecution = async (executionId) => {
    try {
      const res = await api.post(`/workflows/executions/${executionId}/retry`);
      if (res.data.success) {
        setSuccessMsg('Execution retried!');
        handleViewExecutionDetail(executionId);
        setTimeout(() => setSuccessMsg(''), 4000);
      }
    } catch (err) { setErrorMsg('Retry failed.'); }
  };

  const onConnect = useCallback((params) => setEdges((eds) => addEdge(params, eds)), [setEdges]);

  const addNodeToCanvas = (type, actionType = 'assign_lead') => {
    const newNodeId = `node_${Date.now()}`;
    const position = { x: 250, y: nodes.length * 120 + 80 };
    let newNode;
    if (type === 'action') {
      let label = 'Assign Lead';
      let config = { userId: 'auto_round_robin' };
      if (actionType === 'create_task') {
        label = 'Create Follow-up Task';
        config = { taskTitle: 'Follow-up Call', dueDays: 1 };
      } else if (actionType === 'send_email') {
        label = 'Send Email';
        config = { useLeadEmail: true, subject: 'Follow-up' };
      }
      newNode = {
        id: newNodeId, type: 'action', position,
        data: { category: 'action', actionType, label, config }
      };
    } else {
      newNode = {
        id: newNodeId, type: 'condition', position,
        data: { category: 'condition', label: 'Lead Score > 50', config: { field: 'leadScore', operator: 'greater_than', value: 50 } }
      };
    }
    if (newNode) setNodes((nds) => [...nds, newNode]);
  };

  const filteredWorkflows = workflows.filter(wf => wf.name.toLowerCase().includes(searchQuery.toLowerCase()) && (statusFilter === 'ALL' || wf.status === statusFilter));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center space-x-2">
            <GitBranch className="text-indigo-600" size={28} />
            <span>Visual Workflow Automation</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">Automate CRM actions, leads, tasks, and notifications with visual pipelines.</p>
        </div>
        <div className="mt-4 sm:mt-0 flex items-center space-x-3">
          {activeTab !== 'dashboard' && (
            <button onClick={() => setActiveTab('dashboard')} className="px-4 py-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-lg text-sm font-semibold">Dashboard</button>
          )}
          {activeTab === 'dashboard' && (
            <button onClick={handleCreateNewWorkflow} className="flex items-center space-x-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-semibold shadow">
              <Plus size={18} /><span>Create Workflow</span>
            </button>
          )}
        </div>
      </div>

      {successMsg && <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-sm font-medium">{successMsg}</div>}
      {errorMsg && <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-sm font-medium">{errorMsg}</div>}

      {loading && (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
          <span className="ml-3 text-sm text-slate-600 font-medium">Loading workflows...</span>
        </div>
      )}

      {!loading && activeTab === 'dashboard' && (
        <div className="space-y-6">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input type="text" placeholder="Search workflows..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm" />
            </div>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium text-slate-700">
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="DRAFT">Draft</option>
              <option value="PAUSED">Paused</option>
              <option value="FAILED">Failed</option>
            </select>
          </div>

          {filteredWorkflows.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredWorkflows.map((wf) => (
                <div key={wf._id} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between mb-3">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase border ${
                        wf.status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-700 border-slate-200'
                      }`}>{wf.status}</span>
                      <div className="flex items-center space-x-1">
                        <button onClick={() => handleTestWorkflow(wf._id)} title="Test Run" className="p-1.5 text-slate-400 hover:text-indigo-600"><Play size={16} /></button>
                        <button onClick={() => handleEditWorkflow(wf)} title="Edit" className="p-1.5 text-slate-400 hover:text-indigo-600"><Edit3 size={16} /></button>
                        <button onClick={() => handleDeleteWorkflow(wf._id)} title="Delete" className="p-1.5 text-slate-400 hover:text-rose-600"><Trash2 size={16} /></button>
                      </div>
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 mb-1">{wf.name}</h3>
                    <p className="text-xs text-slate-500 line-clamp-2 mb-4">{wf.description || 'No description'}</p>
                    <div className="space-y-1 text-xs text-slate-600 pt-3 border-t">
                      <div className="flex justify-between"><span className="text-slate-400">Trigger:</span><span className="font-mono text-indigo-600">{wf.triggerType}</span></div>
                      <div className="flex justify-between"><span className="text-slate-400">Executions:</span><span className="font-semibold">{wf.executionCount || 0}</span></div>
                    </div>
                  </div>
                  <div className="mt-6 pt-4 border-t flex items-center justify-between">
                    {wf.status === 'ACTIVE' ? (
                      <button onClick={() => handleDeactivateWorkflow(wf._id)} className="px-3 py-1.5 bg-amber-50 text-amber-800 rounded-lg text-xs font-semibold">Pause</button>
                    ) : (
                      <button onClick={() => handleActivateWorkflow(wf._id)} className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-semibold">Activate</button>
                    )}
                    <button onClick={() => handleViewExecutions(wf)} className="text-xs font-semibold text-indigo-600 flex items-center space-x-1"><span>Logs</span><ChevronRight size={14} /></button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-4">
              <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto">
                <GitBranch size={32} />
              </div>
              <div className="max-w-sm mx-auto">
                <h3 className="text-base font-bold text-slate-900">No workflows found</h3>
                <p className="text-xs text-slate-500 mt-1">Get started by creating your first automated sales pipeline workflow.</p>
              </div>
              <button onClick={handleCreateNewWorkflow} className="inline-flex items-center space-x-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-semibold shadow">
                <Plus size={18} /><span>Create Workflow</span>
              </button>
            </div>
          )}
        </div>
      )}

      {activeTab === 'editor' && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex items-center space-x-4 flex-1">
              <input type="text" value={workflowName} onChange={(e) => setWorkflowName(e.target.value)} className="px-3 py-2 bg-slate-50 border rounded-lg text-sm font-bold w-72" />
              <select value={triggerType} onChange={(e) => setTriggerType(e.target.value)} className="px-3 py-2 bg-slate-50 border rounded-lg text-sm font-medium">
                <option value="LEAD_CREATED">Lead Created</option>
                <option value="LEAD_UPDATED">Lead Updated</option>
                <option value="LEAD_ASSIGNED">Lead Assigned</option>
                <option value="LEAD_STAGE_CHANGED">Lead Stage Changed</option>
              </select>
            </div>
            <button onClick={handleSaveWorkflow} className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-semibold">Save Workflow</button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Nodes Palette</h3>
              <button onClick={() => addNodeToCanvas('action', 'assign_lead')} className="w-full text-left px-3.5 py-2 bg-slate-50 hover:bg-indigo-50 rounded-lg text-xs font-semibold text-slate-700 border">Assign Lead</button>
              <button onClick={() => addNodeToCanvas('action', 'create_task')} className="w-full text-left px-3.5 py-2 bg-slate-50 hover:bg-indigo-50 rounded-lg text-xs font-semibold text-slate-700 border">Create Follow-up Task</button>
              <button onClick={() => addNodeToCanvas('action', 'send_email')} className="w-full text-left px-3.5 py-2 bg-slate-50 hover:bg-indigo-50 rounded-lg text-xs font-semibold text-slate-700 border">Send Email</button>
              <button onClick={() => addNodeToCanvas('condition')} className="w-full text-left px-3.5 py-2 bg-amber-50 hover:bg-amber-100 rounded-lg text-xs font-semibold text-amber-800 border">Condition Branch</button>
              {selectedNode && (
                <div className="pt-4 border-t space-y-2">
                  <div className="flex justify-between"><span className="text-xs font-bold">Selected Node</span><button onClick={() => setNodes(nodes.filter(n => n.id !== selectedNode.id))} className="text-rose-600 text-xs">Delete</button></div>
                  <input type="text" value={selectedNode.data.label || ''} onChange={(e) => {
                    const l = e.target.value;
                    setNodes(nodes.map(n => n.id === selectedNode.id ? { ...n, data: { ...n.data, label: l } } : n));
                    setSelectedNode({ ...selectedNode, data: { ...selectedNode.data, label: l } });
                  }} className="w-full px-2 py-1 border rounded text-xs" />
                </div>
              )}
            </div>
            <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 h-[600px]">
              <ReactFlow nodes={nodes} edges={edges} onNodesChange={onNodesChange} onEdgesChange={onEdgesChange} onConnect={onConnect} onNodeClick={(_, node) => setSelectedNode(node)} nodeTypes={nodeTypes} fitView>
                <Background color="#cbd5e1" gap={16} /><Controls /><MiniMap />
              </ReactFlow>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'history' && selectedWorkflow && (
        <div className="space-y-6">
          <div className="bg-white p-5 rounded-2xl border flex items-center justify-between">
            <h2 className="text-lg font-bold">{selectedWorkflow.name} – Executions</h2>
            <button onClick={() => handleViewExecutions(selectedWorkflow)} className="px-4 py-2 bg-slate-100 rounded-lg text-xs font-semibold">Refresh</button>
          </div>
          <div className="bg-white rounded-2xl border overflow-hidden">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500">
                <tr><th className="p-4">Trigger</th><th className="p-4">Lead</th><th className="p-4">Status</th><th className="p-4">Started</th><th className="p-4 text-right">Inspect</th></tr>
              </thead>
              <tbody className="divide-y">
                {executions.map(exec => (
                  <tr key={exec._id} className="hover:bg-slate-50">
                    <td className="p-4 font-mono text-xs text-indigo-600">{exec.triggerEvent}</td>
                    <td className="p-4 font-medium">{exec.relatedLeadId?.name || '—'}</td>
                    <td className="p-4"><span className={`px-2.5 py-1 rounded-full text-xs font-bold ${exec.status === 'COMPLETED' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>{exec.status}</span></td>
                    <td className="p-4 text-xs text-slate-500">{new Date(exec.startedAt).toLocaleString()}</td>
                    <td className="p-4 text-right"><button onClick={() => handleViewExecutionDetail(exec._id)} className="px-3 py-1 bg-indigo-50 text-indigo-700 rounded text-xs font-semibold">View</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'detail' && selectedExecution && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl border flex items-center justify-between">
            <div>
              <span className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase ${selectedExecution.status === 'COMPLETED' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>{selectedExecution.status}</span>
              <h2 className="text-xl font-bold mt-2">Trigger: {selectedExecution.triggerEvent}</h2>
              <p className="text-xs text-slate-500 mt-1">Lead: {selectedExecution.relatedLeadId?.name}</p>
            </div>
            {selectedExecution.status === 'FAILED' && (
              <button onClick={() => handleRetryExecution(selectedExecution._id)} className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold flex items-center space-x-2">
                <RefreshCw size={16} /><span>Retry Execution</span>
              </button>
            )}
          </div>
          <div className="bg-white p-6 rounded-2xl border space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400">Node Logs</h3>
            {selectedExecution.executionLogs?.map((log, idx) => (
              <div key={idx} className={`p-4 rounded-xl border flex items-start justify-between ${log.status === 'SUCCESS' ? 'bg-emerald-50 border-emerald-200' : 'bg-rose-50 border-rose-200'}`}>
                <div>
                  <div className="flex items-center space-x-2">
                    {log.status === 'SUCCESS' ? <CheckCircle2 size={16} className="text-emerald-600" /> : <XCircle size={16} className="text-rose-600" />}
                    <span className="font-bold text-sm">{log.nodeLabel || log.nodeType}</span>
                  </div>
                  {log.error && <p className="text-xs font-semibold text-rose-600 mt-1">Error: {log.error}</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
