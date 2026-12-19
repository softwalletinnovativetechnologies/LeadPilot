const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../../middleware/auth');
const {
  getWorkflows,
  getWorkflowById,
  createWorkflow,
  updateWorkflow,
  deleteWorkflow,
  activateWorkflow,
  deactivateWorkflow,
  testWorkflow,
  getWorkflowExecutions,
  getAllOrgExecutions,
  getExecutionById,
  retryExecution
} = require('../../controllers/workflowController');

router.use(protect);

router.route('/')
  .get(getWorkflows)
  .post(authorize('ORG_ADMIN', 'SALES_MANAGER', 'owner', 'admin', 'manager'), createWorkflow);

// Global executions routes
router.get('/executions/all', getAllOrgExecutions);
router.get('/executions/:executionId', getExecutionById);
router.post('/executions/:executionId/retry', authorize('ORG_ADMIN', 'SALES_MANAGER', 'owner', 'admin', 'manager'), retryExecution);

router.route('/:id')
  .get(getWorkflowById)
  .put(authorize('ORG_ADMIN', 'SALES_MANAGER', 'owner', 'admin', 'manager'), updateWorkflow)
  .delete(authorize('ORG_ADMIN', 'SALES_MANAGER', 'owner', 'admin', 'manager'), deleteWorkflow);

router.post('/:id/activate', authorize('ORG_ADMIN', 'SALES_MANAGER', 'owner', 'admin', 'manager'), activateWorkflow);
router.post('/:id/deactivate', authorize('ORG_ADMIN', 'SALES_MANAGER', 'owner', 'admin', 'manager'), deactivateWorkflow);
router.post('/:id/test', authorize('ORG_ADMIN', 'SALES_MANAGER', 'owner', 'admin', 'manager'), testWorkflow);
router.get('/:id/executions', getWorkflowExecutions);

module.exports = router;
