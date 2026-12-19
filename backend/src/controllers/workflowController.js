const Workflow = require('../models/Workflow');
const WorkflowExecution = require('../models/WorkflowExecution');
const { validateWorkflowGraph } = require('../services/workflowValidationService');
const { triggerWorkflows } = require('../services/workflowExecutionEngine');
const Lead = require('../models/Lead');

const getWorkflows = async (req, res, next) => {
  try {
    const { status, search, triggerType } = req.query;
    const query = { organizationId: req.organizationId };
    if (status && status !== 'ALL') query.status = status;
    if (triggerType) query.triggerType = triggerType;
    if (search) query.name = { $regex: search, $options: 'i' };

    const workflows = await Workflow.find(query).sort({ updatedAt: -1 });
    res.status(200).json({ success: true, count: workflows.length, data: workflows });
  } catch (error) { next(error); }
};

const getWorkflowById = async (req, res, next) => {
  try {
    const workflow = await Workflow.findOne({ _id: req.params.id, organizationId: req.organizationId });
    if (!workflow) return res.status(404).json({ success: false, message: 'Workflow not found' });
    res.status(200).json({ success: true, data: workflow });
  } catch (error) { next(error); }
};

const createWorkflow = async (req, res, next) => {
  try {
    const { name, description, triggerType, triggerConfig, nodes, edges, status } = req.body;
    const validation = await validateWorkflowGraph({ name, triggerType, nodes, edges }, req.organizationId);
    if (!validation.isValid) {
      return res.status(400).json({ success: false, message: 'Invalid workflow configuration', errors: validation.errors });
    }
    const workflow = await Workflow.create({
      organizationId: req.organizationId,
      name, description, triggerType, triggerConfig: triggerConfig || {},
      nodes: nodes || [], edges: edges || [], status: status || 'DRAFT',
      createdBy: req.user._id, updatedBy: req.user._id
    });
    res.status(201).json({ success: true, data: workflow });
  } catch (error) { next(error); }
};

const updateWorkflow = async (req, res, next) => {
  try {
    let workflow = await Workflow.findOne({ _id: req.params.id, organizationId: req.organizationId });
    if (!workflow) return res.status(404).json({ success: false, message: 'Workflow not found' });

    const { name, description, triggerType, triggerConfig, nodes, edges, status } = req.body;
    if (nodes || edges || triggerType) {
      const validation = await validateWorkflowGraph({
        name: name || workflow.name, triggerType: triggerType || workflow.triggerType,
        nodes: nodes || workflow.nodes, edges: edges || workflow.edges
      }, req.organizationId);
      if (!validation.isValid) {
        return res.status(400).json({ success: false, message: 'Invalid workflow configuration', errors: validation.errors });
      }
    }

    workflow.name = name !== undefined ? name : workflow.name;
    workflow.description = description !== undefined ? description : workflow.description;
    workflow.triggerType = triggerType !== undefined ? triggerType : workflow.triggerType;
    workflow.triggerConfig = triggerConfig !== undefined ? triggerConfig : workflow.triggerConfig;
    workflow.nodes = nodes !== undefined ? nodes : workflow.nodes;
    workflow.edges = edges !== undefined ? edges : workflow.edges;
    workflow.status = status !== undefined ? status : workflow.status;
    workflow.updatedBy = req.user._id;

    await workflow.save();
    res.status(200).json({ success: true, data: workflow });
  } catch (error) { next(error); }
};

const deleteWorkflow = async (req, res, next) => {
  try {
    const workflow = await Workflow.findOne({ _id: req.params.id, organizationId: req.organizationId });
    if (!workflow) return res.status(404).json({ success: false, message: 'Workflow not found' });
    await workflow.deleteOne();
    await WorkflowExecution.deleteMany({ workflowId: workflow._id });
    res.status(200).json({ success: true, message: 'Workflow deleted successfully' });
  } catch (error) { next(error); }
};

const activateWorkflow = async (req, res, next) => {
  try {
    const workflow = await Workflow.findOne({ _id: req.params.id, organizationId: req.organizationId });
    if (!workflow) return res.status(404).json({ success: false, message: 'Workflow not found' });
    const validation = await validateWorkflowGraph(workflow, req.organizationId);
    if (!validation.isValid) {
      return res.status(400).json({ success: false, message: 'Cannot activate invalid workflow', errors: validation.errors });
    }
    workflow.status = 'ACTIVE';
    workflow.updatedBy = req.user._id;
    await workflow.save();
    res.status(200).json({ success: true, data: workflow });
  } catch (error) { next(error); }
};

const deactivateWorkflow = async (req, res, next) => {
  try {
    const workflow = await Workflow.findOne({ _id: req.params.id, organizationId: req.organizationId });
    if (!workflow) return res.status(404).json({ success: false, message: 'Workflow not found' });
    workflow.status = 'PAUSED';
    workflow.updatedBy = req.user._id;
    await workflow.save();
    res.status(200).json({ success: true, data: workflow });
  } catch (error) { next(error); }
};


const testWorkflow = async (req, res, next) => {
  try {
    const workflow = await Workflow.findOne({ _id: req.params.id, organizationId: req.organizationId });
    if (!workflow) return res.status(404).json({ success: false, message: 'Workflow not found' });
    const { leadId } = req.body;
    let targetLead = leadId ? await Lead.findOne({ _id: leadId, organizationId: req.organizationId }) : null;
    if (!targetLead) targetLead = await Lead.findOne({ organizationId: req.organizationId }).sort({ createdAt: -1 });
    if (!targetLead) return res.status(400).json({ success: false, message: 'No lead found to test workflow.' });

    await triggerWorkflows(workflow.triggerType, req.organizationId, targetLead._id);
    const latestExecution = await WorkflowExecution.findOne({ organizationId: req.organizationId, workflowId: workflow._id }).sort({ startedAt: -1 });
    res.status(200).json({ success: true, message: 'Test execution completed', execution: latestExecution });
  } catch (error) { next(error); }
};

const getWorkflowExecutions = async (req, res, next) => {
  try {
    const workflow = await Workflow.findOne({ _id: req.params.id, organizationId: req.organizationId });
    if (!workflow) return res.status(404).json({ success: false, message: 'Workflow not found' });
    const executions = await WorkflowExecution.find({ organizationId: req.organizationId, workflowId: workflow._id })
      .populate('relatedLeadId', 'name email companyName leadStatus priority aiScore')
      .sort({ startedAt: -1 }).limit(50);
    res.status(200).json({ success: true, count: executions.length, data: executions });
  } catch (error) { next(error); }
};

const getAllOrgExecutions = async (req, res, next) => {
  try {
    const executions = await WorkflowExecution.find({ organizationId: req.organizationId })
      .populate('workflowId', 'name triggerType status')
      .populate('relatedLeadId', 'name email companyName leadStatus priority')
      .sort({ startedAt: -1 }).limit(100);
    res.status(200).json({ success: true, count: executions.length, data: executions });
  } catch (error) { next(error); }
};

const getExecutionById = async (req, res, next) => {
  try {
    const execution = await WorkflowExecution.findOne({ _id: req.params.executionId, organizationId: req.organizationId })
      .populate('workflowId', 'name triggerType nodes edges')
      .populate('relatedLeadId', 'name email companyName leadStatus priority aiScore leadSource');
    if (!execution) return res.status(404).json({ success: false, message: 'Execution not found' });
    res.status(200).json({ success: true, data: execution });
  } catch (error) { next(error); }
};

const retryExecution = async (req, res, next) => {
  try {
    const execution = await WorkflowExecution.findOne({ _id: req.params.executionId, organizationId: req.organizationId });
    if (!execution) return res.status(404).json({ success: false, message: 'Execution not found' });
    if (execution.status !== 'FAILED') return res.status(400).json({ success: false, message: 'Only failed executions can be retried.' });

    execution.retryCount = (execution.retryCount || 0) + 1;
    await execution.save();
    await triggerWorkflows(execution.triggerEvent, req.organizationId, execution.relatedLeadId);
    const updatedExecution = await WorkflowExecution.findById(execution._id);
    res.status(200).json({ success: true, message: 'Execution retry initiated', data: updatedExecution });
  } catch (error) { next(error); }
};

module.exports = {
  getWorkflows, getWorkflowById, createWorkflow, updateWorkflow, deleteWorkflow,
  activateWorkflow, deactivateWorkflow, testWorkflow, getWorkflowExecutions,
  getAllOrgExecutions, getExecutionById, retryExecution
};
