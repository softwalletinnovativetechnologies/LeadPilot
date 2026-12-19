const Workflow = require('../models/Workflow');
const WorkflowExecution = require('../models/WorkflowExecution');
const Lead = require('../models/Lead');
const Task = require('../models/Task');
const Notification = require('../models/Notification');
const User = require('../models/User');

const executeActionNode = async (node, lead, organizationId, executionLog) => {
  const actionType = node.data?.actionType;
  const config = node.data?.config || {};
  let output = {};
  try {
    switch (actionType) {
      case 'assign_lead': {
        let assigneeId = config.userId;
        if (!assigneeId || assigneeId === 'auto_round_robin') {
          const salesReps = await User.find({ organizationId, isActive: true }).sort({ createdAt: 1 });
          if (salesReps.length > 0) assigneeId = salesReps[0]._id;
        }
        if (assigneeId) {
          lead.assignedSalesRepresentative = assigneeId;
          lead.assignedTo = assigneeId;
          await lead.save();
          output = { assignedTo: assigneeId, message: 'Lead assigned' };
        } else {
          throw new Error('No rep found.');
        }
        break;
      }
      case 'update_lead_status': {
        const s = config.status || config.leadStatus;
        if (s) { lead.leadStatus = s; lead.status = s; await lead.save(); output = { status: s }; }
        else throw new Error('Status required.');
        break;
      }
      case 'update_lead_priority': {
        const p = config.priority;
        if (p) { lead.priority = p; await lead.save(); output = { priority: p }; }
        else throw new Error('Priority required.');
        break;
      }
      case 'create_follow_up_task':
      case 'create_task': {
        const title = config.taskTitle || `Follow up with ${lead.name}`;
        const task = await Task.create({
          organizationId, title, relatedLead: lead._id,
          assignedTo: lead.assignedSalesRepresentative || lead.assignedTo || (await User.findOne({ organizationId }))?._id,
          createdBy: (await User.findOne({ organizationId }))?._id,
          dueDate: new Date(Date.now() + 86400000), status: 'pending'
        });
        output = { taskId: task._id };
        break;
      }
      case 'send_email': {
        lead.activityHistory.push({ action: 'EMAIL_SENT', details: `Subject: ${config.subject}`, timestamp: new Date() });
        await lead.save();
        output = { status: 'sent' };
        break;
      }
      case 'create_in_app_notification': {
        const recipient = lead.assignedSalesRepresentative || lead.assignedTo;
        if (recipient) {
          await Notification.create({ organizationId, recipient, title: 'Workflow Alert', message: config.message || 'Alert', type: 'general' });
        }
        output = { notified: true };
        break;
      }
      case 'update_pipeline_stage': {
        const st = config.stage || config.pipelineStage;
        if (st) { lead.leadStatus = st; lead.status = st; await lead.save(); output = { stage: st }; }
        break;
      }
      default:
        output = { executed: true };
    }
    executionLog.status = 'SUCCESS';
    executionLog.output = output;
  } catch (err) {
    executionLog.status = 'FAILED';
    executionLog.error = err.message;
    throw err;
  }
};


const evaluateConditionNode = (node, lead) => {
  const config = node.data?.config || {};
  const { field, operator, value } = config;
  if (!field || !operator) return true;

  const leadObj = lead.toObject ? lead.toObject() : lead;
  let leadVal = leadObj[field];
  if (leadVal === undefined && (field === 'leadScore' || field === 'score')) {
    leadVal = leadObj.aiScore !== undefined ? leadObj.aiScore : leadObj.leadScore;
  }
  if (leadVal === undefined) leadVal = lead[field];

  if (leadVal === undefined && value === undefined) return true;

  const numLeadVal = Number(leadVal);
  const numVal = Number(value);
  const isNumeric = !isNaN(numLeadVal) && !isNaN(numVal) && typeof leadVal !== 'boolean' && typeof value !== 'boolean';

  switch (operator) {
    case 'greater_than':
    case '>':
      return isNumeric ? numLeadVal > numVal : String(leadVal) > String(value);
    case 'greater_than_or_equal':
    case '>=':
      return isNumeric ? numLeadVal >= numVal : String(leadVal) >= String(value);
    case 'less_than':
    case '<':
      return isNumeric ? numLeadVal < numVal : String(leadVal) < String(value);
    case 'less_than_or_equal':
    case '<=':
      return isNumeric ? numLeadVal <= numVal : String(leadVal) <= String(value);
    case 'equals':
    case '==':
    case '=':
      return String(leadVal).toLowerCase() === String(value).toLowerCase();
    case 'not_equals':
    case '!=':
      return String(leadVal).toLowerCase() !== String(value).toLowerCase();
    case 'contains':
      return String(leadVal).toLowerCase().includes(String(value).toLowerCase());
    default:
      return true;
  }
};

const triggerWorkflows = async (triggerEvent, organizationId, leadId) => {
  if (!organizationId) return;
  try {
    const activeWorkflows = await Workflow.find({ organizationId, status: 'ACTIVE', triggerType: triggerEvent });
    if (!activeWorkflows || activeWorkflows.length === 0) return;
    const lead = await Lead.findOne({ _id: leadId, organizationId });
    if (!lead) return;

    for (const workflow of activeWorkflows) {
      const execution = await WorkflowExecution.create({
        organizationId, workflowId: workflow._id, triggerEvent, relatedLeadId: lead._id, status: 'RUNNING', executionLogs: []
      });
      try {
        const nodes = workflow.nodes || [];
        const edges = workflow.edges || [];
        const triggerNode = nodes.find(n => n.type === 'trigger' || n.data?.category === 'trigger' || n.data?.triggerType === triggerEvent) || nodes[0];
        if (!triggerNode) throw new Error('Trigger node not found');

        let currentNodeId = triggerNode.id;
        let failCount = 0;

        while (currentNodeId) {
          execution.currentNodeId = currentNodeId;
          const currentNode = nodes.find(n => n.id === currentNodeId);
          if (!currentNode) break;

          const logEntry = { nodeId: currentNode.id, nodeType: currentNode.type, nodeLabel: currentNode.data?.label || currentNode.id, status: 'RUNNING' };

          if (currentNode.type === 'action' || currentNode.data?.category === 'action') {
            try {
              await executeActionNode(currentNode, lead, organizationId, logEntry);
            } catch (err) {
              failCount++;
              logEntry.status = 'FAILED';
              logEntry.error = err.message;
              execution.executionLogs.push(logEntry);
              break;
            }
            execution.executionLogs.push(logEntry);
            const nextEdge = edges.find(e => e.source === currentNodeId);
            currentNodeId = nextEdge ? nextEdge.target : null;
          } else if (currentNode.type === 'condition' || currentNode.data?.category === 'condition') {
            const conditionResult = evaluateConditionNode(currentNode, lead);
            logEntry.status = 'SUCCESS';
            logEntry.output = { conditionMet: conditionResult };
            execution.executionLogs.push(logEntry);

            const handleId = conditionResult ? 'true' : 'false';
            const nextEdge = edges.find(e => e.source === currentNodeId && e.sourceHandle === handleId) ||
                             edges.find(e => e.source === currentNodeId && (!e.sourceHandle || e.sourceHandle === (conditionResult ? 'true' : 'false')));
            currentNodeId = nextEdge ? nextEdge.target : null;
          } else {
            logEntry.status = 'SUCCESS';
            execution.executionLogs.push(logEntry);
            const nextEdge = edges.find(e => e.source === currentNodeId);
            currentNodeId = nextEdge ? nextEdge.target : null;
          }
        }

        const finalStatus = failCount > 0 ? 'FAILED' : 'COMPLETED';
        execution.status = finalStatus;
        execution.completedAt = new Date();
        await execution.save();
        workflow.executionCount = (workflow.executionCount || 0) + 1;
        workflow.lastExecutionStatus = finalStatus;
        workflow.lastExecutedAt = new Date();
        await workflow.save();
      } catch (err) {
        execution.status = 'FAILED';
        execution.completedAt = new Date();
        execution.errorDetails = { message: err.message };
        await execution.save();
      }
    }
  } catch (err) {
    console.error('Trigger error:', err);
  }
};

module.exports = { triggerWorkflows, executeActionNode, evaluateConditionNode };
