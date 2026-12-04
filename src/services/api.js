// Adresse du serveur backend
export const URL_API = import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1';

// Envoie une requete au serveur avec le jeton JWT s'il existe
export async function requeteApi(chemin, options = {}) {
  const token = localStorage.getItem('token');

  const entetes = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (token) {
    entetes.Authorization = `Bearer ${token}`;
  }

  const reponse = await fetch(`${URL_API}${chemin}`, {
    ...options,
    headers: entetes,
  });

  let donnees = null;
  if ((reponse.headers.get('content-type') || '').includes('application/json')) {
    donnees = await reponse.json();
  }

  // Si le jeton a expire (401), on le supprime et on previent App
  if (reponse.status === 401 && chemin !== '/auth/login') {
    localStorage.removeItem('token');
    window.dispatchEvent(new Event('jeton-expire'));
    throw new Error('Votre session a expiré. Veuillez vous reconnecter.');
  }

  if (!reponse.ok) {
    const msg = Array.isArray(donnees?.message)
      ? donnees.message.join(', ')
      : donnees?.message || `Erreur serveur (${reponse.status})`;
    const erreur = new Error(msg);
    erreur.status = reponse.status;
    throw erreur;
  }

  return donnees;
}
