const express = require('express');
const { getLeads, createLead } = require('../controllers/leadController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.route('/')
  .get(getLeads)
  .post(createLead);

module.exports = router;
