const express = require('express');
const router = express.Router();
const {
  getPublicProposal,
  acceptPublicProposal,
  rejectPublicProposal
} = require('../controllers/proposalController');

// Public secure routes (no internal organization API exposure, authenticated via publicToken)
router.get('/:token', getPublicProposal);
router.post('/:token/accept', acceptPublicProposal);
router.post('/:token/reject', rejectPublicProposal);

module.exports = router;
