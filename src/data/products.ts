export interface ProductSizeOption {
  id: 'S' | 'G';
  label: string;
  price: number;
}

export interface ProductExtraOption {
  id: string;
  name: string;
  price: number;
  defaultSelected: boolean;
}

export interface Product {
  id: string;
  name: string;
  categoryId: string;
  basePrice: number;
  hasSizes?: boolean;
  sizes?: ProductSizeOption[];
  extras?: ProductExtraOption[];
  description?: string;
}

const FRITES_EXTRA: ProductExtraOption[] = [
  { id: 'extra-frites', name: 'Supplément Frites', price: 5, defaultSelected: false }
];

export const PRODUCTS: Product[] = [
  // ================= Tacos (12) =================
  { id: 'tacos-dinde', name: 'Tacos Dinde', categoryId: 'tacos', basePrice: 25, extras: FRITES_EXTRA },
  { id: 'tacos-kefta', name: 'Tacos Kefta', categoryId: 'tacos', basePrice: 25, extras: FRITES_EXTRA },
  { id: 'tacos-kefta-boeuf', name: 'Tacos Kefta Boeuf', categoryId: 'tacos', basePrice: 35, extras: FRITES_EXTRA },
  { id: 'tacos-escalope', name: 'Tacos Escalope', categoryId: 'tacos', basePrice: 25, extras: FRITES_EXTRA },
  { id: 'tacos-nuggets', name: 'Tacos Nuggets', categoryId: 'tacos', basePrice: 25, extras: FRITES_EXTRA },
  { id: 'tacos-mixte', name: 'Tacos Mixte', categoryId: 'tacos', basePrice: 35, extras: FRITES_EXTRA },
  { id: 'tacos-saucisse', name: 'Tacos Saucisse', categoryId: 'tacos', basePrice: 24, extras: FRITES_EXTRA },
  { id: 'tacos-krispi', name: 'Tacos Krispi', categoryId: 'tacos', basePrice: 30, extras: FRITES_EXTRA },
  { id: 'burratos', name: 'Burratos', categoryId: 'tacos', basePrice: 20, extras: FRITES_EXTRA },
  { id: 'tacos-shwarma', name: 'Tacos Shwarma', categoryId: 'tacos', basePrice: 28, extras: FRITES_EXTRA },
  { id: 'tacos-xl', name: 'Tacos XL', categoryId: 'tacos', basePrice: 40, extras: FRITES_EXTRA },
  { id: 'tacos-xxl', name: 'Tacos XXL', categoryId: 'tacos', basePrice: 50, extras: FRITES_EXTRA },

  // ================= Plats (9) =================
  { id: 'plat-dinde', name: 'Plat Dinde', categoryId: 'plats', basePrice: 30 },
  { id: 'plat-kafta', name: 'Plat Kafta', categoryId: 'plats', basePrice: 28 },
  { id: 'plat-kafta-boeuf', name: 'Plat Kafta Boeuf', categoryId: 'plats', basePrice: 35 },
  { id: 'plat-nuggette', name: 'Plat Nuggette', categoryId: 'plats', basePrice: 30 },
  { id: 'plat-escalope', name: 'Plat Escalope', categoryId: 'plats', basePrice: 30 },
  { id: 'plat-krispi', name: 'Plat Krispi', categoryId: 'plats', basePrice: 32 },
  { id: 'plat-saucisse', name: 'Plat Saucisse', categoryId: 'plats', basePrice: 25 },
  { id: 'plat-mixte', name: 'Plat Mixte', categoryId: 'plats', basePrice: 40 },
  { id: 'plat-shwarma', name: 'Plat Shwarma', categoryId: 'plats', basePrice: 30 },

  // ================= Chika (10) =================
  { id: 'chika-dinde', name: 'Chika Dinde', categoryId: 'chika', basePrice: 19, extras: FRITES_EXTRA },
  { id: 'chika-kafta', name: 'Chika Kafta', categoryId: 'chika', basePrice: 19, extras: FRITES_EXTRA },
  { id: 'chika-kafta-boeuf', name: 'Chika Kafta Boeuf', categoryId: 'chika', basePrice: 25, extras: FRITES_EXTRA },
  { id: 'chika-saucisse', name: 'Chika Saucisse', categoryId: 'chika', basePrice: 15, extras: FRITES_EXTRA },
  { id: 'chika-nuggette', name: 'Chika Nuggette', categoryId: 'chika', basePrice: 19, extras: FRITES_EXTRA },
  { id: 'chika-escalope', name: 'Chika Escalope', categoryId: 'chika', basePrice: 19, extras: FRITES_EXTRA },
  { id: 'chika-krispi', name: 'Chika Krispi', categoryId: 'chika', basePrice: 22, extras: FRITES_EXTRA },
  { id: 'chika-thon', name: 'Chika Thon', categoryId: 'chika', basePrice: 15, extras: FRITES_EXTRA },
  { id: 'chika-mixte', name: 'Chika Mixte', categoryId: 'chika', basePrice: 17, extras: FRITES_EXTRA },
  { id: 'chika-shwarma', name: 'Chika Shwarma', categoryId: 'chika', basePrice: 22, extras: FRITES_EXTRA },

  // ================= Panini (10) =================
  { id: 'panini-dinde', name: 'Panini Dinde', categoryId: 'panini', basePrice: 15, extras: FRITES_EXTRA },
  { id: 'panini-kafta', name: 'Panini Kafta', categoryId: 'panini', basePrice: 15, extras: FRITES_EXTRA },
  { id: 'panini-kafta-boeuf', name: 'Panini Kafta Boeuf', categoryId: 'panini', basePrice: 22, extras: FRITES_EXTRA },
  { id: 'panini-escalope', name: 'Panini Escalope', categoryId: 'panini', basePrice: 15, extras: FRITES_EXTRA },
  { id: 'panini-nuggette', name: 'Panini Nuggette', categoryId: 'panini', basePrice: 15, extras: FRITES_EXTRA },
  { id: 'panini-saucisse', name: 'Panini Saucisse', categoryId: 'panini', basePrice: 13, extras: FRITES_EXTRA },
  { id: 'panini-krispi', name: 'Panini Krispi', categoryId: 'panini', basePrice: 19, extras: FRITES_EXTRA },
  { id: 'panini-thon', name: 'Panini Thon', categoryId: 'panini', basePrice: 12, extras: FRITES_EXTRA },
  { id: 'panini-mixte', name: 'Panini Mixte', categoryId: 'panini', basePrice: 20, extras: FRITES_EXTRA },
  { id: 'panini-shwarma', name: 'Panini Shwarma', categoryId: 'panini', basePrice: 17, extras: FRITES_EXTRA },

  // ================= Pasticcio (9) =================
  { id: 'pasticcio-dinde', name: 'Pasticcio Dinde', categoryId: 'pasticcio', basePrice: 25 },
  { id: 'pasticcio-kafta', name: 'Pasticcio Kafta', categoryId: 'pasticcio', basePrice: 25 },
  { id: 'pasticcio-nuggette', name: 'Pasticcio Nuggette', categoryId: 'pasticcio', basePrice: 25 },
  { id: 'pasticcio-escalope', name: 'Pasticcio Escalope', categoryId: 'pasticcio', basePrice: 25 },
  { id: 'pasticcio-saucisse', name: 'Pasticcio Saucisse', categoryId: 'pasticcio', basePrice: 23 },
  { id: 'pasticcio-krispi', name: 'Pasticcio Krispi', categoryId: 'pasticcio', basePrice: 28 },
  { id: 'pasticcio-kafta-boeuf', name: 'Pasticcio Kafta Boeuf', categoryId: 'pasticcio', basePrice: 35 },
  { id: 'pasticcio-mixte', name: 'Pasticcio Mixte', categoryId: 'pasticcio', basePrice: 30 },
  { id: 'pasticcio-shwarma', name: 'Pasticcio Shwarma', categoryId: 'pasticcio', basePrice: 28 },

  // ================= Gratiné (11) =================
  { id: 'gratine-dinde', name: 'Gratiné Dinde', categoryId: 'gratine', basePrice: 30 },
  { id: 'gratine-kafta', name: 'Gratiné Kafta', categoryId: 'gratine', basePrice: 30 },
  { id: 'gratine-kafta-boeuf', name: 'Gratiné Kafta Boeuf', categoryId: 'gratine', basePrice: 40 },
  { id: 'gratine-escalope', name: 'Gratiné Escalope', categoryId: 'gratine', basePrice: 30 },
  { id: 'gratine-nuggette', name: 'Gratiné Nuggette', categoryId: 'gratine', basePrice: 30 },
  { id: 'gratine-saucisse', name: 'Gratiné Saucisse', categoryId: 'gratine', basePrice: 28 },
  { id: 'gratine-krispi', name: 'Gratiné Krispi', categoryId: 'gratine', basePrice: 35 },
  { id: 'gratine-mixte', name: 'Gratiné Mixte', categoryId: 'gratine', basePrice: 40 },
  { id: 'gratine-shwarma', name: 'Gratiné Shwarma', categoryId: 'gratine', basePrice: 33 },
  { id: 'gratine-xl', name: 'Gratiné XL', categoryId: 'gratine', basePrice: 45 },
  { id: 'gratine-xxl', name: 'Gratiné XXL', categoryId: 'gratine', basePrice: 55 },

  // ================= Hamburger (8) =================
  { id: 'hamburger-classic', name: 'Hamburger', categoryId: 'hamburger', basePrice: 15, extras: FRITES_EXTRA },
  { id: 'burger-boeuf', name: 'Burger Boeuf', categoryId: 'hamburger', basePrice: 22, extras: FRITES_EXTRA },
  { id: 'cheese-burger', name: 'Cheese Burger', categoryId: 'hamburger', basePrice: 17, extras: FRITES_EXTRA },
  { id: 'double-cheese', name: 'Double Cheese', categoryId: 'hamburger', basePrice: 19, extras: FRITES_EXTRA },
  { id: 'double-burger', name: 'Double Burger', categoryId: 'hamburger', basePrice: 22, extras: FRITES_EXTRA },
  { id: 'chicken-burger', name: 'Chicken Burger', categoryId: 'hamburger', basePrice: 19, extras: FRITES_EXTRA },
  { id: 'double-chicken', name: 'Double Chicken', categoryId: 'hamburger', basePrice: 24, extras: FRITES_EXTRA },
  { id: 'burger-krispi', name: 'Burger Krispi', categoryId: 'hamburger', basePrice: 22, extras: FRITES_EXTRA },

  // ================= Salade (9) =================
  { id: 'salade-nicoise', name: 'Salade Nicoise', categoryId: 'salade', basePrice: 15 },
  { id: 'salade-eco', name: 'Salade Eco', categoryId: 'salade', basePrice: 10 },
  { id: 'salade-dinde', name: 'Salade Dinde', categoryId: 'salade', basePrice: 20 },
  { id: 'salade-kafta', name: 'Salade Kafta', categoryId: 'salade', basePrice: 20 },
  { id: 'salade-krispi', name: 'Salade Krispi', categoryId: 'salade', basePrice: 20 },
  { id: 'salade-chicken', name: 'Salade Chicken', categoryId: 'salade', basePrice: 20 },
  { id: 'salade-avocat', name: 'Salade Avocat', categoryId: 'salade', basePrice: 18 },
  { id: 'salade-mixte', name: 'Salade Mixte', categoryId: 'salade', basePrice: 25 },
  { id: 'salade-shwarma', name: 'Salade Shwarma', categoryId: 'salade', basePrice: 23 },

  // ================= Boissons (8) =================
  { id: 'jus-orange', name: 'Jus Orange', categoryId: 'boissons', basePrice: 15 },
  { id: 'jus-avocat', name: 'Jus Avocat', categoryId: 'boissons', basePrice: 20 },
  { id: 'avocat-fruits-secs', name: 'Avocat aux fruits secs', categoryId: 'boissons', basePrice: 30 },
  { id: 'jus-pomme', name: 'Jus Pomme', categoryId: 'boissons', basePrice: 15 },
  { id: 'jus-banane', name: 'Jus Banane', categoryId: 'boissons', basePrice: 15 },
  { id: 'jus-panachi', name: 'Jus Panachi', categoryId: 'boissons', basePrice: 23 },
  { id: 'eau-minerale', name: 'Eau minérale', categoryId: 'boissons', basePrice: 6 },
  { id: 'canette', name: 'Canette', categoryId: 'boissons', basePrice: 6 },

  // ================= Menus (4) =================
  { id: 'menu-extra-1', name: 'Menu EXTRA 1', categoryId: 'menus', basePrice: 45 },
  { id: 'menu-extra-2', name: 'Menu EXTRA 2', categoryId: 'menus', basePrice: 45 },
  { id: 'menu-extra-3', name: 'Menu EXTRA 3', categoryId: 'menus', basePrice: 35 },
  { id: 'menu-extra-4', name: 'Menu EXTRA 4', categoryId: 'menus', basePrice: 40 },

  // ================= Extra Box (8) =================
  { id: 'extra-box-dinde', name: 'Extra Box Dinde', categoryId: 'extra-box', basePrice: 25 },
  { id: 'extra-box-kafta', name: 'Extra Box Kafta', categoryId: 'extra-box', basePrice: 25 },
  { id: 'extra-box-krispi', name: 'Extra Box Krispi', categoryId: 'extra-box', basePrice: 28 },
  { id: 'extra-box-boeuf', name: 'Extra Box Boeuf', categoryId: 'extra-box', basePrice: 32 },
  { id: 'extra-box-saucisse', name: 'Extra Box Saucisse', categoryId: 'extra-box', basePrice: 22 },
  { id: 'extra-box-escalope', name: 'Extra Box Escalope', categoryId: 'extra-box', basePrice: 25 },
  { id: 'extra-box-nugget', name: 'Extra Box Nugget', categoryId: 'extra-box', basePrice: 25 },
  { id: 'extra-box-mixte', name: 'Extra Box Mixte', categoryId: 'extra-box', basePrice: 35 },

  // ================= Sandwich (10) =================
  { id: 'sandwich-dinde', name: 'Sandwich Dinde', categoryId: 'sandwich', basePrice: 12, extras: FRITES_EXTRA },
  { id: 'sandwich-kefta', name: 'Sandwich Kefta', categoryId: 'sandwich', basePrice: 12, extras: FRITES_EXTRA },
  { id: 'sandwich-kefta-boeuf', name: 'Sandwich Kefta Boeuf', categoryId: 'sandwich', basePrice: 20, extras: FRITES_EXTRA },
  { id: 'sandwich-escalope', name: 'Sandwich Escalope', categoryId: 'sandwich', basePrice: 12, extras: FRITES_EXTRA },
  { id: 'sandwich-saucisse', name: 'Sandwich Saucisse', categoryId: 'sandwich', basePrice: 10, extras: FRITES_EXTRA },
  { id: 'sandwich-nuggets', name: 'Sandwich Nuggets', categoryId: 'sandwich', basePrice: 12, extras: FRITES_EXTRA },
  { id: 'sandwich-krispi', name: 'Sandwich Krispi', categoryId: 'sandwich', basePrice: 15, extras: FRITES_EXTRA },
  { id: 'sandwich-thon', name: 'Sandwich Thon', categoryId: 'sandwich', basePrice: 9, extras: FRITES_EXTRA },
  { id: 'sandwich-mixte', name: 'Sandwich Mixte', categoryId: 'sandwich', basePrice: 17, extras: FRITES_EXTRA },
  { id: 'sandwich-shwarma', name: 'Sandwich Shwarma', categoryId: 'sandwich', basePrice: 15, extras: FRITES_EXTRA },

  // ================= Pizza (9) =================
  {
    id: 'pizza-margarita',
    name: 'Pizza Margarita',
    categoryId: 'pizza',
    basePrice: 20,
    hasSizes: true,
    sizes: [
      { id: 'S', label: 'Petite (S)', price: 20 },
      { id: 'G', label: 'Grande (G)', price: 25 }
    ]
  },
  {
    id: 'pizza-thon',
    name: 'Pizza Thon',
    categoryId: 'pizza',
    basePrice: 25,
    hasSizes: true,
    sizes: [
      { id: 'S', label: 'Petite (S)', price: 25 },
      { id: 'G', label: 'Grande (G)', price: 30 }
    ]
  },
  {
    id: 'pizza-kafta',
    name: 'Pizza Kafta',
    categoryId: 'pizza',
    basePrice: 25,
    hasSizes: true,
    sizes: [
      { id: 'S', label: 'Petite (S)', price: 25 },
      { id: 'G', label: 'Grande (G)', price: 32 }
    ]
  },
  {
    id: 'pizza-kafta-boeuf',
    name: 'Pizza Kafta Boeuf',
    categoryId: 'pizza',
    basePrice: 38,
    hasSizes: true,
    sizes: [
      { id: 'S', label: 'Petite (S)', price: 38 },
      { id: 'G', label: 'Grande (G)', price: 50 }
    ]
  },
  {
    id: 'pizza-dinde',
    name: 'Pizza Dinde',
    categoryId: 'pizza',
    basePrice: 28,
    hasSizes: true,
    sizes: [
      { id: 'S', label: 'Petite (S)', price: 28 },
      { id: 'G', label: 'Grande (G)', price: 35 }
    ]
  },
  {
    id: 'pizza-fruit-de-mer',
    name: 'Pizza Fruit de mer',
    categoryId: 'pizza',
    basePrice: 30,
    hasSizes: true,
    sizes: [
      { id: 'S', label: 'Petite (S)', price: 30 },
      { id: 'G', label: 'Grande (G)', price: 40 }
    ]
  },
  {
    id: 'pizza-mixte',
    name: 'Pizza Mixte',
    categoryId: 'pizza',
    basePrice: 32,
    hasSizes: true,
    sizes: [
      { id: 'S', label: 'Petite (S)', price: 32 },
      { id: 'G', label: 'Grande (G)', price: 42 }
    ]
  },
  {
    id: 'pizza-4-saisons',
    name: 'Pizza 4 Saisons',
    categoryId: 'pizza',
    basePrice: 35,
    hasSizes: true,
    sizes: [
      { id: 'S', label: 'Petite (S)', price: 35 },
      { id: 'G', label: 'Grande (G)', price: 45 }
    ]
  },
  {
    id: 'pizza-calzone-au-choix',
    name: 'Pizza Calzone au choix',
    categoryId: 'pizza',
    basePrice: 40
  }
];

// Helper to check count
export const TOTAL_PRODUCTS_COUNT = PRODUCTS.length; // 117
