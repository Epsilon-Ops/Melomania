// YouTube est lu via son lecteur officiel (IFrame API). Melomania ne télécharge
// ni n'extrait jamais l'audio : la lecture reste celle de YouTube.

let apiPromise = null;

export function loadYT() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (apiPromise) return apiPromise;
  apiPromise = new Promise((resolve, reject) => {
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      resolve(window.YT);
    };
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.async = true;
    script.onerror = () => {
      apiPromise = null;
      reject(new Error('YouTube inaccessible'));
    };
    document.head.appendChild(script);
  });
  return apiPromise;
}

export async function fetchYouTubeMeta(id) {
  try {
    const url = `https://www.youtube.com/oembed?url=${encodeURIComponent(
      `https://www.youtube.com/watch?v=${id}`
    )}&format=json`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    return { title: data.title, artists: data.author_name };
  } catch {
    return null;
  }
}

export const thumbFor = (id) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
