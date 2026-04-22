# Mon Avocat IA ⚖️

Assistant juridique intelligent propulsé par l'IA. Posez votre problème juridique et obtenez une réponse claire et détaillée, 24h/24, 7j/7.

## Fonctionnalités

- 💬 **Chat juridique IA** — Posez vos questions et obtenez des réponses détaillées avec références légales
- 📂 **Catégories** — Droit du travail, famille, logement, consommation, pénal, affaires
- 📜 **Historique** — Retrouvez toutes vos consultations passées
- 🔒 **Authentification** — Compte sécurisé avec JWT
- 📱 **Mobile** — Application React Native (Expo)
- 🌐 **Web** — Interface web responsive

## Architecture

```
mon-avocat/
├── server.js              # Serveur Express
├── database.js            # SQLite
├── routes/
│   ├── auth.js            # Inscription / Connexion
│   ├── chat.js            # Envoi de messages (OpenAI)
│   └── conversations.js   # Gestion des conversations
├── middleware/
│   └── auth.js            # Middleware JWT
├── public/                # Frontend web
│   ├── index.html
│   ├── css/style.css
│   └── js/app.js
└── mobile/                # App React Native
    ├── App.js
    └── src/
        ├── api.js
        ├── constants.js
        └── screens/
```

## Installation

### 1. Backend + Web

```bash
cd mon-avocat
npm install
```

Créez un fichier `.env` :

```
OPENAI_API_KEY=sk-votre-cle-openai
JWT_SECRET=un-secret-aleatoire-long
PORT=3000
```

Lancez le serveur :

```bash
npm run dev
```

Ouvrez http://localhost:3000

### 2. Application Mobile

```bash
cd mon-avocat/mobile
npm install
npx expo start
```

> ⚠️ Modifiez l'URL du serveur dans `mobile/src/constants.js` (variable `DEV_URL`) avec l'IP de votre machine.

## API Endpoints

| Méthode | Route | Description |
|---------|-------|-------------|
| POST | `/api/auth/register` | Inscription |
| POST | `/api/auth/login` | Connexion |
| POST | `/api/chat/send` | Envoyer un message |
| GET | `/api/conversations` | Lister les conversations |
| GET | `/api/conversations/:id` | Détail d'une conversation |
| DELETE | `/api/conversations/:id` | Supprimer une conversation |

## Technologies

- **Backend** : Node.js, Express, SQLite (better-sqlite3), OpenAI API
- **Web** : HTML/CSS/JS vanilla
- **Mobile** : React Native, Expo, React Navigation
- **Sécurité** : bcrypt, JWT, Helmet, rate limiting

---

⚖️ *Les informations fournies sont à titre indicatif et ne remplacent pas un avis juridique professionnel.*
