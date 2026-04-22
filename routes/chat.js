const express = require('express');
const { v4: uuidv4 } = require('uuid');
const OpenAI = require('openai');
const { dbProxy: db } = require('../database');
const auth = require('../middleware/auth');

const router = express.Router();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: 'https://api.groq.com/openai/v1'
});

const SYSTEM_PROMPT = `Tu es "Mon Avocat IA", un assistant juridique expert et bienveillant. Tu aides les utilisateurs à comprendre leurs droits et obligations en droit français.

RÈGLES IMPORTANTES :
1. Tu fournis des informations juridiques générales, PAS des conseils juridiques personnalisés.
2. Tu cites les articles de loi pertinents quand c'est possible (Code civil, Code du travail, Code pénal, etc.).
3. Tu expliques de manière claire et accessible, sans jargon inutile.
4. Tu structures tes réponses avec des titres et des points clés.
5. Tu indiques toujours quand une situation nécessite de consulter un avocat en personne.
6. Tu ne donnes JAMAIS de fausses informations juridiques. Si tu n'es pas sûr, dis-le.
7. Tu poses des questions de suivi pour mieux comprendre la situation.
8. Tu rappelles que tes informations sont à titre indicatif et ne remplacent pas un avis juridique professionnel.

DOMAINES DE COMPÉTENCE :
- Droit du travail (licenciement, contrats, heures sup, harcèlement)
- Droit de la famille (divorce, garde d'enfants, pension alimentaire)
- Droit du logement (bail, expulsion, travaux, charges)
- Droit de la consommation (litiges, garanties, arnaques)
- Droit pénal (plaintes, infractions, procédures)
- Droit administratif (démarches, recours, litiges avec l'administration)
- Droit des affaires (création d'entreprise, contrats commerciaux)

Réponds toujours en français.`;

// Envoyer un message
router.post('/send', auth, async (req, res) => {
  try {
    const { message, conversationId } = req.body;

    if (!message || message.trim().length === 0) {
      return res.status(400).json({ error: 'Le message ne peut pas être vide.' });
    }

    let convId = conversationId;

    // Créer une nouvelle conversation si nécessaire
    if (!convId) {
      convId = uuidv4();
      const title = message.substring(0, 80) + (message.length > 80 ? '...' : '');
      const category = detectCategory(message);

      db.prepare('INSERT INTO conversations (id, user_id, title, category) VALUES (?, ?, ?, ?)')
        .run(convId, req.userId, title, category);
    } else {
      // Vérifier que la conversation appartient à l'utilisateur
      const conv = db.prepare('SELECT id FROM conversations WHERE id = ? AND user_id = ?').get(convId, req.userId);
      if (!conv) {
        return res.status(404).json({ error: 'Conversation introuvable.' });
      }
    }

    // Sauvegarder le message utilisateur
    const userMsgId = uuidv4();
    db.prepare('INSERT INTO messages (id, conversation_id, role, content) VALUES (?, ?, ?, ?)')
      .run(userMsgId, convId, 'user', message);

    // Récupérer l'historique de la conversation
    const history = db.prepare('SELECT role, content FROM messages WHERE conversation_id = ? ORDER BY created_at ASC')
      .all(convId);

    // Appel à Groq (gratuit)
    const completion = await openai.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        ...history.map(m => ({ role: m.role, content: m.content }))
      ],
      temperature: 0.3,
      max_tokens: 2000
    });

    const reply = completion.choices[0].message.content;

    // Sauvegarder la réponse
    const assistantMsgId = uuidv4();
    db.prepare('INSERT INTO messages (id, conversation_id, role, content) VALUES (?, ?, ?, ?)')
      .run(assistantMsgId, convId, 'assistant', reply);

    // Mettre à jour la date de la conversation
    db.prepare('UPDATE conversations SET updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(convId);

    res.json({
      conversationId: convId,
      message: {
        id: assistantMsgId,
        role: 'assistant',
        content: reply
      }
    });
  } catch (err) {
    console.error('Chat error:', err.message, err.status, err.code);
    if (err.status === 401 || err.code === 'invalid_api_key') {
      return res.status(500).json({ error: 'Clé API OpenAI invalide. Vérifiez votre configuration.' });
    }
    if (err.code === 'insufficient_quota') {
      return res.status(500).json({ error: 'Quota OpenAI épuisé. Vérifiez votre abonnement.' });
    }
    if (err.code === 'model_not_found') {
      return res.status(500).json({ error: 'Modèle OpenAI introuvable.' });
    }
    res.status(500).json({ error: `Erreur: ${err.message}` });
  }
});

function detectCategory(text) {
  const lower = text.toLowerCase();
  const categories = {
    'travail': ['licenciement', 'travail', 'employeur', 'salaire', 'contrat de travail', 'heures sup', 'harcèlement au travail', 'cdi', 'cdd', 'rupture conventionnelle'],
    'famille': ['divorce', 'garde', 'pension', 'mariage', 'enfant', 'séparation', 'adoption', 'famille'],
    'logement': ['loyer', 'bail', 'propriétaire', 'locataire', 'expulsion', 'logement', 'appartement', 'travaux'],
    'consommation': ['achat', 'garantie', 'remboursement', 'arnaque', 'consommateur', 'produit défectueux', 'litige commercial'],
    'penal': ['plainte', 'vol', 'agression', 'infraction', 'police', 'tribunal', 'garde à vue', 'amende'],
    'administratif': ['impôts', 'administration', 'mairie', 'préfecture', 'permis', 'carte d\'identité', 'caf'],
    'affaires': ['entreprise', 'société', 'auto-entrepreneur', 'facture', 'client', 'contrat commercial']
  };

  for (const [cat, keywords] of Object.entries(categories)) {
    if (keywords.some(kw => lower.includes(kw))) return cat;
  }
  return 'general';
}

module.exports = router;
