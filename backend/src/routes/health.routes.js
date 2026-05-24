const express = require('express');

const router = express.Router();

router.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Backend healthy',
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;

