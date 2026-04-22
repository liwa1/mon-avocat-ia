// Configuration API - Changez l'URL selon votre serveur
const DEV_URL = 'http://192.168.1.100:3000';
const PROD_URL = 'https://votre-domaine.com';

export const API_BASE = __DEV__ ? DEV_URL : PROD_URL;
export const API_URL = `${API_BASE}/api`;

export const COLORS = {
  primary: '#1a365d',
  primaryLight: '#2b6cb0',
  primaryDark: '#0f2440',
  accent: '#d69e2e',
  accentLight: '#ecc94b',
  bg: '#f7fafc',
  card: '#ffffff',
  text: '#2d3748',
  textLight: '#718096',
  textInverse: '#f7fafc',
  border: '#e2e8f0',
  success: '#48bb78',
  error: '#fc8181',
  userMsg: '#ebf4ff',
  assistantMsg: '#ffffff',
};

export const CATEGORIES = [
  { key: 'travail', label: 'Droit du travail', icon: '💼', prompt: "J'ai un problème avec mon employeur concernant " },
  { key: 'famille', label: 'Droit de la famille', icon: '👨‍👩‍👧‍👦', prompt: "J'ai une question sur une situation familiale concernant " },
  { key: 'logement', label: 'Droit du logement', icon: '🏠', prompt: "J'ai un litige avec mon propriétaire/locataire concernant " },
  { key: 'consommation', label: 'Consommation', icon: '🛒', prompt: "J'ai un problème de consommation concernant " },
  { key: 'penal', label: 'Droit pénal', icon: '⚖️', prompt: 'Je souhaite porter plainte pour ' },
  { key: 'affaires', label: 'Droit des affaires', icon: '🏢', prompt: "J'ai une question sur la gestion de mon entreprise concernant " },
];

export const CATEGORY_ICONS = {
  travail: '💼',
  famille: '👨‍👩‍👧‍👦',
  logement: '🏠',
  consommation: '🛒',
  penal: '⚖️',
  administratif: '🏛️',
  affaires: '🏢',
  general: '💬',
};
