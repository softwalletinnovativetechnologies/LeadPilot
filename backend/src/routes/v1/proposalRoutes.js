const express = require('express');
const router = express.Router();
const {
  createProposal,
  getProposals,
  getProposalById,
  updateProposal,
  createProposalVersion,
  sendProposal,
  generateProposalPDF
} = require('../../controllers/proposalController');
const { protect } = require('../../middleware/auth');

router.use(protect);

router.route('/')
  .get(getProposals)
  .post(createProposal);

router.route('/:id')
  .get(getProposalById)
  .put(updateProposal);

router.route('/:id/version')
  .post(createProposalVersion);

router.route('/:id/send')
  .post(sendProposal);

router.route('/:id/pdf')
  .get(generateProposalPDF);

module.exports = router;
