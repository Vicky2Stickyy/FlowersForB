// Names and colours shared by the UI and the 3D builders.

export const FLOWER_INFO: { id: string; name: string }[] = [
  { id: 'rose', name: 'Rose' },
  { id: 'lily', name: 'Pink lily' },
  { id: 'tigerlily', name: 'Tiger lily' },
  { id: 'peony', name: 'Peony' },
  { id: 'tulip', name: 'Tulip' },
  { id: 'daisy', name: 'Daisy' },
  { id: 'lavender', name: 'Lavender' },
  { id: 'eucalyptus', name: 'Eucalyptus' },
  { id: 'ranunculus', name: 'Ranunculus' },
  { id: 'cosmos', name: 'Cosmos' },
  { id: 'babysbreath', name: "Baby's breath" },
  { id: 'anemone', name: 'Anemone' },
  { id: 'sweetpea', name: 'Sweet pea' },
  { id: 'fern', name: 'Fern' },
];

export const WRAP_INFO: { id: string; name: string; swatch: string }[] = [
  { id: 'kraft', name: 'Kraft', swatch: 'linear-gradient(135deg,#d0a982,#a87b50)' },
  { id: 'tissue', name: 'Blush tissue', swatch: 'linear-gradient(135deg,#fbe3e2,#eeb7bf)' },
  { id: 'linen', name: 'Linen', swatch: 'repeating-linear-gradient(45deg,#efe6d7 0 3px,#ddd0bb 3px 6px)' },
  { id: 'newsprint', name: 'Newsprint', swatch: 'repeating-linear-gradient(0deg,#ece7dc 0 4px,#c9c2b3 4px 5px)' },
  { id: 'velvet', name: 'Plum velvet', swatch: 'linear-gradient(135deg,#7a5292,#35233f)' },
  { id: 'moon', name: 'Midnight', swatch: 'radial-gradient(circle at 30% 30%,#f2d68e 0 1.4px,transparent 2px) 0 0/9px 9px,#263058' },
  { id: 'sage', name: 'Sage paper', swatch: 'linear-gradient(135deg,#b9c9ab,#8ea482)' },
  { id: 'gingham', name: 'Pink gingham', swatch: 'repeating-linear-gradient(0deg,rgba(236,140,165,.55) 0 6px,transparent 6px 12px),repeating-linear-gradient(90deg,rgba(236,140,165,.55) 0 6px,#fff6f7 6px 12px)' },
  { id: 'foil', name: 'Gold foil', swatch: 'linear-gradient(135deg,#fff1b8,#d6a84a 40%,#fbe3a0 60%,#a97a2a)' },
  { id: 'noir', name: 'Noir', swatch: 'linear-gradient(135deg,#2a2a2e,#0b0b0e)' },
  { id: 'iridescent', name: 'Iridescent', swatch: 'linear-gradient(135deg,#d9f4ff,#f6d6ff 35%,#fff3c9 65%,#c9ffe9)' },
  { id: 'burlap', name: 'Burlap', swatch: 'repeating-linear-gradient(0deg,#b89a6c 0 2px,#a3865a 2px 4px),#b89a6c' },
];

export const RIBBON_INFO: { id: string; name: string; color: string }[] = [
  { id: 'blush', name: 'Blush', color: '#f2a7b4' },
  { id: 'cream', name: 'Cream', color: '#f6ecdc' },
  { id: 'sage', name: 'Sage', color: '#a3bb99' },
  { id: 'wine', name: 'Wine', color: '#8e2f45' },
  { id: 'sky', name: 'Sky', color: '#a9c8e6' },
  { id: 'gold', name: 'Gold', color: '#e4c27a' },
];

export const FONTS = [
  { name: 'Loopy', css: "'Caveat', cursive" },
  { name: 'Elegant', css: "'Dancing Script', cursive" },
  { name: 'Scribbled', css: "'Homemade Apple', cursive" },
];

export const esc = (s: string) =>
  s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
