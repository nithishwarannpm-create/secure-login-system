// routes/indexRoutes.js
const express = require('express');
const router = express.Router();

router.get('/', (req, res) => {
  res.render('home', { title: 'Secure Login System' });
});

module.exports = router;
