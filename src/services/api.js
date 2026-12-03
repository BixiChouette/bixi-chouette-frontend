// Adresse du serveur backend (on peut la changer dans .env avec VITE_API_URL)
export const URL_API = import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1';

// Petite fonction simple pour parler au serveur et envoyer le jeton JWT automatiquement
export async function requeteApi(chemin, options = {}, onJetonExpire = null) {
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

  // On lit le JSON si le serveur en renvoie un
  let donnees = null;
  const typeContenu = reponse.headers.get('content-type') || '';
  if (typeContenu.includes('application/json')) {
    donnees = await reponse.json();
  }

  // Si le jeton a expire ou est invalide (401), on deconnecte l'utilisateur
  if (reponse.status === 401 && chemin !== '/auth/login') {
    localStorage.removeItem('token');
    if (onJetonExpire) {
      onJetonExpire();
    }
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
