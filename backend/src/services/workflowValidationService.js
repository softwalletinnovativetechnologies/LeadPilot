const Workflow = require('../models/Workflow');
const User = require('../models/User');
const Lead = require('../models/Lead');
const Task = require('../models/Task');
const Notification = require('../models/Notification');

/**
 * Validates a workflow graph configuration and structure.
 * Ensures trigger node exists, node connections are valid, and required node configs are set.
 */
const validateWorkflowGraph = async (workflowData, organizationId) => {
  const errors = [];
  const { name, triggerType, nodes, edges } = workflowData;

  if (!name || !name.trim()) {
    errors.push('Workflow name is required.');
  }

  if (!triggerType) {
    errors.push('Workflow trigger type is required.');
  }

  if (!nodes || !Array.isArray(nodes) || nodes.length === 0) {
    errors.push('Workflow must contain at least a trigger node and action nodes.');
    return { isValid: false, errors };
  }

  // Check for trigger node
  const triggerNodes = nodes.filter(n => n.type === 'trigger' || n.data?.category === 'trigger');
  if (triggerNodes.length === 0) {
    errors.push('Workflow must have a configured Trigger node.');
  } else if (triggerNodes.length > 1) {
    errors.push('Workflow can only have one primary Trigger node.');
  }

  // Check edge references
  if (edges && Array.isArray(edges)) {
    const nodeIds = new Set(nodes.map(n => n.id));
    for (const edge of edges) {
      if (!nodeIds.has(edge.source)) {
        errors.push(`Edge references non-existent source node ID: "${edge.source}".`);
      }
      if (!nodeIds.has(edge.target)) {
        errors.push(`Edge references non-existent target node ID: "${edge.target}".`);
      }
    }
  }

  // Validate individual node configurations
  for (const node of nodes) {
    const nodeType = node.data?.actionType || node.data?.triggerType || node.type;
    const config = node.data?.config || {};

    if (node.type === 'action' || node.data?.category === 'action') {
      if (nodeType === 'assign_lead') {
        if (config.userId && config.userId !== 'auto_round_robin') {
          // Verify user belongs to organization
          const userExists = await User.findOne({ _id: config.userId, organizationId });
          if (!userExists) {
            errors.push(`Action node "${node.data?.label || node.id}" assigns lead to an invalid or external user.`);
          }
        }
      } else if (nodeType === 'send_email') {
        if (!config.recipientEmail && !config.useLeadEmail) {
          errors.push(`Send Email node "${node.data?.label || node.id}" requires a recipient email or use lead email flag.`);
        }
        if (!config.subject || !config.subject.trim()) {
          errors.push(`Send Email node "${node.data?.label || node.id}" requires an email subject.`);
        }
      } else if (nodeType === 'create_task' || nodeType === 'create_follow_up_task') {
        if (!config.taskTitle || !config.taskTitle.trim()) {
          errors.push(`Create Task node "${node.data?.label || node.id}" requires a task title.`);
        }
      }
    }

    if (node.type === 'condition' || node.data?.category === 'condition') {
      if (!config.field) {
        errors.push(`Condition node "${node.data?.label || node.id}" requires a field to evaluate.`);
      }
      if (!config.operator) {
        errors.push(`Condition node "${node.data?.label || node.id}" requires an evaluation operator.`);
      }
    }
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};

module.exports = {
  validateWorkflowGraph
};

