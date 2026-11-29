// Thèmes : chaque thème est un dégradé de 4 couleurs (c1 à c4).
// « cover » ne fixe pas de couleurs : elles sont tirées de la pochette du titre en cours.
// Ajoutez ou modifiez des thèmes librement : ils apparaissent dans Réglages.
export const THEMES = [
  { id: 'diamond', name: 'Diamond', colors: ['#2fd3ff', '#b38cff', '#ff7ad9', '#ffe08a'] },
  { id: 'autumn', name: 'Autumn', colors: ['#ff5470', '#f97316', '#eab308', '#fb7185'] },
  { id: 'aurora', name: 'Aurora', colors: ['#22d3ee', '#4ade80', '#a78bfa', '#f0abfc'] },
  { id: 'sakura', name: 'Sakura', colors: ['#f9a8d4', '#f472b6', '#c4b5fd', '#fda4af'] },
  { id: 'ocean', name: 'Océan', colors: ['#0ea5e9', '#2563eb', '#22d3ee', '#6366f1'] },
  { id: 'sunset', name: 'Sunset', colors: ['#f43f5e', '#fb923c', '#fde047', '#c026d3'] },
  { id: 'forest', name: 'Forêt', colors: ['#16a34a', '#84cc16', '#facc15', '#0d9488'] },
  { id: 'galaxy', name: 'Galaxie', colors: ['#8b5cf6', '#ec4899', '#38bdf8', '#fbbf24'] },
  { id: 'cover', name: 'Pochette', colors: null },

  // Nature & paysages
  { id: 'lavender', name: 'Lavande', colors: ['#a78bfa', '#c4b5fd', '#818cf8', '#e9d5ff'] },
  { id: 'tropical', name: 'Tropical', colors: ['#06d6a0', '#00b4d8', '#90e0ef', '#f9c74f'] },
  { id: 'desert', name: 'Désert', colors: ['#d4a373', '#e9c46a', '#f4a261', '#bc6c25'] },
  { id: 'emerald', name: 'Émeraude', colors: ['#059669', '#10b981', '#34d399', '#a7f3d0'] },
  { id: 'volcano', name: 'Volcan', colors: ['#991b1b', '#dc2626', '#f97316', '#facc15'] },
  { id: 'arctic', name: 'Arctique', colors: ['#bae6fd', '#7dd3fc', '#38bdf8', '#e0f2fe'] },
  { id: 'coral', name: 'Corail', colors: ['#fb7185', '#fda4af', '#fdba74', '#fb923c'] },
  { id: 'meadow', name: 'Prairie', colors: ['#84cc16', '#bef264', '#facc15', '#4ade80'] },
  { id: 'midnight', name: 'Minuit', colors: ['#020617', '#1e3a8a', '#4338ca', '#818cf8'] },

  // Couleurs premium
  { id: 'royal', name: 'Royal', colors: ['#312e81', '#6d28d9', '#a78bfa', '#fbbf24'] },
  { id: 'gold', name: 'Gold', colors: ['#ca8a04', '#eab308', '#fde047', '#fef3c7'] },
  { id: 'silver', name: 'Silver', colors: ['#64748b', '#94a3b8', '#cbd5e1', '#f1f5f9'] },
  { id: 'platinum', name: 'Platinum', colors: ['#71717a', '#a1a1aa', '#d4d4d8', '#fafafa'] },
  { id: 'ruby', name: 'Ruby', colors: ['#9f1239', '#e11d48', '#fb7185', '#fda4af'] },
  { id: 'sapphire', name: 'Sapphire', colors: ['#1e40af', '#2563eb', '#60a5fa', '#93c5fd'] },
  { id: 'amethyst', name: 'Amethyst', colors: ['#6b21a8', '#9333ea', '#c084fc', '#e9d5ff'] },
  { id: 'rose-gold', name: 'Rose Gold', colors: ['#be7c68', '#dca38e', '#f0c4b3', '#fce4d6'] },

  // Ambiances modernes
  { id: 'neon', name: 'Neon', colors: ['#00f5ff', '#ff00e5', '#39ff14', '#fff700'] },
  { id: 'cyberpunk', name: 'Cyberpunk', colors: ['#ff00ff', '#00ffff', '#ff2a6d', '#05d9e8'] },
  { id: 'synthwave', name: 'Synthwave', colors: ['#ff2975', '#f222ff', '#8c1eff', '#00d4ff'] },
  { id: 'vaporwave', name: 'Vaporwave', colors: ['#ff71ce', '#01cdfe', '#b967ff', '#05ffa1'] },
  { id: 'holographic', name: 'Holographic', colors: ['#a5f3fc', '#f0abfc', '#c4b5fd', '#fbcfe8'] },
  { id: 'electric', name: 'Electric', colors: ['#2563eb', '#7c3aed', '#06b6d4', '#d946ef'] },
  { id: 'matrix', name: 'Matrix', colors: ['#052e16', '#15803d', '#22c55e', '#86efac'] },
  { id: 'toxic', name: 'Toxic', colors: ['#365314', '#65a30d', '#a3e635', '#d9f99d'] },
  { id: 'laser', name: 'Laser', colors: ['#ef4444', '#8b5cf6', '#06b6d4', '#22c55e'] },

  // Doux & pastel
  { id: 'pastel', name: 'Pastel', colors: ['#fecdd3', '#ddd6fe', '#bae6fd', '#bbf7d0'] },
  { id: 'cotton-candy', name: 'Cotton Candy', colors: ['#f9a8d4', '#c4b5fd', '#93c5fd', '#fbcfe8'] },
  { id: 'peach', name: 'Pêche', colors: ['#fed7aa', '#fdba74', '#fb923c', '#fecaca'] },
  { id: 'mint', name: 'Mint', colors: ['#a7f3d0', '#6ee7b7', '#99f6e4', '#ccfbf1'] },
  { id: 'lemonade', name: 'Lemonade', colors: ['#fef08a', '#fde047', '#bef264', '#86efac'] },
  { id: 'dream', name: 'Dream', colors: ['#c4b5fd', '#f0abfc', '#fbcfe8', '#bfdbfe'] },
  { id: 'vanilla', name: 'Vanilla', colors: ['#fef3c7', '#fde68a', '#fed7aa', '#f5d0a9'] },

  // Sombres & élégants
  { id: 'obsidian', name: 'Obsidian', colors: ['#09090b', '#27272a', '#52525b', '#a1a1aa'] },
  { id: 'noir', name: 'Noir', colors: ['#000000', '#171717', '#404040', '#737373'] },
  { id: 'blood-moon', name: 'Blood Moon', colors: ['#450a0a', '#991b1b', '#dc2626', '#f87171'] },
  { id: 'dark-purple', name: 'Dark Purple', colors: ['#1e1033', '#581c87', '#7e22ce', '#c084fc'] },
  { id: 'deep-blue', name: 'Deep Blue', colors: ['#020617', '#172554', '#1e40af', '#3b82f6'] },
  { id: 'carbon', name: 'Carbon', colors: ['#18181b', '#3f3f46', '#71717a', '#d4d4d8'] },
  { id: 'espresso', name: 'Espresso', colors: ['#291810', '#593d2b', '#956b50', '#d6b89c'] },

  // Créatifs & originaux
  { id: 'candy', name: 'Candy', colors: ['#ec4899', '#f472b6', '#a855f7', '#38bdf8'] },
  { id: 'fireworks', name: 'Fireworks', colors: ['#f43f5e', '#8b5cf6', '#0ea5e9', '#facc15'] },
  { id: 'rainbow', name: 'Rainbow', colors: ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6'] },
  { id: 'neptune', name: 'Neptune', colors: ['#164e63', '#0891b2', '#22d3ee', '#67e8f9'] },
  { id: 'cosmic', name: 'Cosmic', colors: ['#4c1d95', '#7c3aed', '#db2777', '#2563eb'] },
  { id: 'cherry', name: 'Cherry', colors: ['#881337', '#be123c', '#fb7185', '#fecdd3'] },
  { id: 'blueberry', name: 'Blueberry', colors: ['#312e81', '#4338ca', '#818cf8', '#c7d2fe'] },
  { id: 'mango', name: 'Mango', colors: ['#f97316', '#fb923c', '#facc15', '#fef08a'] },
  { id: 'kiwi', name: 'Kiwi', colors: ['#3f6212', '#65a30d', '#a3e635', '#d9f99d'] },
  { id: 'watermelon', name: 'Watermelon', colors: ['#15803d', '#4ade80', '#fb7185', '#fda4af'] },
  { id: 'northern-lights', name: 'Northern Lights', colors: ['#0f766e', '#2dd4bf', '#818cf8', '#e879f9'] },
  { id: 'stardust', name: 'Stardust', colors: ['#6366f1', '#a78bfa', '#e879f9', '#fef08a'] },
];

export const DEFAULT_COLORS = THEMES[0].colors;
