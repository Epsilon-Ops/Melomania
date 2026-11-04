/**
 * Un titre de la bibliothèque.
 * @typedef {Object} Track
 * @property {string} id
 * @property {'audio'|'video'|'youtube'} type
 * @property {string} title
 * @property {string} artists           Artistes séparés par des virgules
 * @property {string} album
 * @property {string} genre
 * @property {string[]} tags
 * @property {string[]} moods           Identifiants des humeurs
 * @property {boolean} fav
 * @property {number} favAt             Date d'ajout aux favoris
 * @property {boolean} hidden           Masqué sans être supprimé
 * @property {string|null} imageId      Image de la banque
 * @property {number} duration          Durée en secondes (0 si inconnue)
 * @property {{lines: {t: number|null, text: string}[]}|null} lyrics
 * @property {string|null} coverUrl     Pochette YouTube
 * @property {string} [ytId]            Identifiant YouTube
 * @property {number} addedAt
 * @property {number} updatedAt
 */
export {};
