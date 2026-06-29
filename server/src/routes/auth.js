const router = require('express').Router();
const users = require('../db/userRepository');
const auth = require('../auth');
const z = require('zod');

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  displayName: z.string().min(1).max(80),
});

router.post('/register', (req, res) => {
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid input', details: parsed.error.issues });
  const { email, password, displayName } = parsed.data;
  if (users.findByEmail(email)) return res.status(409).json({ error: 'Email already registered' });
  const user = users.create(email, password, displayName);
  const token = auth.sign(user);
  res.status(201).json({ token, user: { id: user.id, email: user.email, displayName: user.display_name } });
});

router.post('/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'Email and password required' });
  const row = users.findByEmail(email);
  if (!row || !users.verifyPassword(row, password)) return res.status(401).json({ error: 'Invalid credentials' });
  const user = users.findById(row.id);
  const token = auth.sign(user);
  res.json({ token, user: { id: user.id, email: user.email, displayName: user.display_name } });
});

module.exports = router;