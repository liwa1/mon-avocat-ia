const express = require('express');
const { dbProxy: db } = require('../database');
const auth = require('../middleware/auth');

const router = express.Router();

// Lister les conversations
router.get('/', auth, (req, res) => {
  const conversations = db.prepare(
    'SELECT id, title, category, created_at, updated_at FROM conversations WHERE user_id = ? ORDER BY updated_at DESC'
  ).all(req.userId);

  res.json(conversations);
});

// Récupérer une conversation avec ses messages
router.get('/:id', auth, (req, res) => {
  const conv = db.prepare('SELECT * FROM conversations WHERE id = ? AND user_id = ?')
    .get(req.params.id, req.userId);

  if (!conv) {
    return res.status(404).json({ error: 'Conversation introuvable.' });
  }

  const messages = db.prepare('SELECT id, role, content, created_at FROM messages WHERE conversation_id = ? ORDER BY created_at ASC')
    .all(req.params.id);

  res.json({ ...conv, messages });
});

// Supprimer une conversation
router.delete('/:id', auth, (req, res) => {
  const conv = db.prepare('SELECT id FROM conversations WHERE id = ? AND user_id = ?')
    .get(req.params.id, req.userId);

  if (!conv) {
    return res.status(404).json({ error: 'Conversation introuvable.' });
  }

  db.prepare('DELETE FROM conversations WHERE id = ?').run(req.params.id);

  res.json({ message: 'Conversation supprimée.' });
});

module.exports = router;
