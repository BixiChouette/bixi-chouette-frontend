// Adresse de base du serveur backend (modifiable dans le fichier .env avec VITE_API_URL)
export const URL_API = import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1';

// Petite fonction utilitaire pour envoyer des requetes au serveur backend.
// Elle ajoute toute seule le jeton de connexion (JWT) s'il est sauvegarde dans le navigateur.
export async function requeteApi(chemin, options = {}, onJetonExpire = null) {
  // On va chercher le jeton sauvegarde lors de la connexion
  const token = localStorage.getItem('token');

  // On dit au serveur qu'on envoie et qu'on attend du JSON
  const entetes = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  // Si l'utilisateur est connecte, on ajoute son jeton dans l'en-tete Authorization
  if (token) {
    entetes.Authorization = `Bearer ${token}`;
  }

  // On envoie la requete HTTP vers le backend (ex: http://localhost:3000/api/v1/auth/login)
  const reponse = await fetch(`${URL_API}${chemin}`, {
    ...options,
    headers: entetes,
  });

  // On essaie de lire le corps JSON seulement si le serveur a vraiment renvoye du JSON
  let donnees = null;
  const typeContenu = reponse.headers.get('content-type') || '';
  if (typeContenu.includes('application/json')) {
    donnees = await reponse.json();
  }

  // Si le serveur repond 401 (jeton absent, invalide ou expire), on efface le jeton
  // et on appelle onJetonExpire() pour ramener la personne sur la page de connexion
  // (Sauf pour /auth/login ou 401 veut juste dire mauvais mot de passe)
  if (reponse.status === 401 && chemin !== '/auth/login') {
    localStorage.removeItem('token');
    if (onJetonExpire) {
      onJetonExpire();
    }
    throw new Error('Votre session a expiré. Veuillez vous reconnecter.');
  }

  // Si le serveur renvoie une erreur (400, 403, 404, 500...), on prepare un message lisible
  if (!reponse.ok) {
    // NestJS renvoie parfois une liste de messages (tableau) lors des erreurs de validation
    const msg = Array.isArray(donnees?.message)
      ? donnees.message.join(', ')
      : donnees?.message || `Erreur serveur (${reponse.status})`;
    const erreur = new Error(msg);
    erreur.status = reponse.status;
    throw erreur;
  }

  // Si tout s'est bien passe, on retourne directement les donnees recues
  return donnees;
}
