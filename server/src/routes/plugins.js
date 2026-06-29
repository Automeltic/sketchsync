const router = require('express').Router();
const auth = require('../auth');
const plugins = require('../db/pluginRepository');
const sessions = require('../db/sessionRepository');
const templates = require('../templates');

router.use(auth.authRequired);

router.get('/', (req, res) => res.json(plugins.list()));
router.get('/templates', (req, res) => res.json(templates.list()));

module.exports = router;