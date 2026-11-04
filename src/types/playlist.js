/**
 * Une playlist manuelle ou intelligente.
 * @typedef {Object} Playlist
 * @property {string} id
 * @property {string} name
 * @property {string} description
 * @property {string} color
 * @property {'manual'|'smart'} kind
 * @property {{fav?: boolean, unheard?: boolean, hidden?: boolean, genre?: string,
 *   tags?: string[], moods?: string[], minDuration?: number}|null} rules
 * @property {string[]} trackIds        Utilisé seulement pour les playlists manuelles
 * @property {string|null} imageId
 * @property {number} addedAt
 */
export {};
