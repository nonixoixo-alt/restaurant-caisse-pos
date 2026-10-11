// Local product photos (100% offline).
// Put the photos in:  src/assets/products/
// Matching is tolerant: accents, spaces, "_" and "-", upper/lower case and common
// spelling variants (kefta/kafta, nugget/nuggets/nuggette, krispi/krispy) are ignored.
// Accepted file names for a product, e.g. "Cheese Burger":
//   "Cheese Burger.jpg", "cheese-burger.jpg", "burger-cheese.jpg"
// and for "Extra Box Dinde": "extra-box-dinde.jpg" or "extrabox-dinde.jpg".
// If a product has no photo, a neutral placeholder with the category emoji is shown.

export const CATEGORY_EMOJI: Record<string, string> = {
  tacos: '🌮',
  plats: '🍽️',
  chika: '🍗',
  panini: '🥪',
  pasticcio: '🍝',
  gratine: '🧀',
  hamburger: '🍔',
  salade: '🥗',
  boissons: '🥤',
  menus: '✨',
  'extra-box': '📦',
  sandwich: '🥖',
  pizza: '🍕',
};

const slugify = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

// Unify common spelling variants so that "kefta" and "kafta" etc. match each other.
const normalizeKey = (value: string): string =>
  slugify(value)
    .replace(/\bkefta\b/g, 'kafta')
    .replace(/\bnuggets\b|\bnuggette\b|\bnuggettes\b/g, 'nugget')
    .replace(/\bkrispy\b/g, 'krispi')
    .replace(/\bshawarma\b|\bwarma\b/g, 'shwarma')
    .replace(/-+/g, '-');

// Vite bundles every photo found in src/assets/products at build time.
const LOCAL_FILES = import.meta.glob(
  '../assets/products/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP}',
  { eager: true, query: '?url', import: 'default' }
) as Record<string, string>;

const IMAGE_BY_KEY: Record<string, string> = {};
for (const [path, url] of Object.entries(LOCAL_FILES)) {
  const fileName = path.split('/').pop() || '';
  const baseName = fileName.replace(/\.[^.]+$/, '');
  IMAGE_BY_KEY[normalizeKey(baseName)] = url;
}

// Words that name the category/family at the start of a product name.
const FAMILY_WORDS = new Set([
  'tacos', 'plat', 'chika', 'panini', 'pasticcio', 'gratine', 'burger', 'hamburger',
  'salade', 'extra', 'box', 'sandwich', 'pizza', 'menu',
]);

// Names a category can have in file names.
function categoryKeys(categoryId: string): string[] {
  const keys = new Set<string>([categoryId, categoryId.replace(/-/g, '')]);
  if (categoryId.endsWith('s')) keys.add(categoryId.slice(0, -1)); // plats -> plat
  if (categoryId === 'hamburger') keys.add('burger');
  return Array.from(keys);
}

function candidateKeys(categoryId: string, productName: string): string[] {
  const full = normalizeKey(productName);
  const tokens = full.split('-').filter(Boolean);
  const rest = tokens.filter((t) => !FAMILY_WORDS.has(t)).join('-');
  const out: string[] = [full];
  for (const cat of categoryKeys(categoryId)) {
    if (rest) out.push(normalizeKey(`${cat}-${rest}`));
    out.push(normalizeKey(`${cat}-${full}`));
  }
  return out;
}

function placeholderImage(categoryId: string): string {
  const emoji = CATEGORY_EMOJI[categoryId] || '🍴';
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' width='400' height='300' viewBox='0 0 400 300'>` +
    `<rect width='400' height='300' fill='#e4e4e7'/>` +
    `<text x='200' y='175' font-size='110' text-anchor='middle'>${emoji}</text></svg>`;
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}

// Kept with the same name/signature used by CaisseView and ProduitsView.
export function getProductImage(categoryId: string, productName: string): string {
  for (const key of candidateKeys(categoryId, productName)) {
    if (IMAGE_BY_KEY[key]) return IMAGE_BY_KEY[key];
  }
  return placeholderImage(categoryId);
}
