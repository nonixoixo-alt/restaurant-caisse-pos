export interface Category {
  id: string;
  name: string;
  iconName: string;
  description?: string;
}

export const CATEGORIES: Category[] = [
  { id: 'tacos', name: 'Tacos', iconName: 'Flame', description: 'Tacos gratinés & classiques' },
  { id: 'plats', name: 'Plats', iconName: 'UtensilsCrossed', description: 'Plats complets garnis' },
  { id: 'chika', name: 'Chika', iconName: 'Beef', description: 'Spécialités Chika marocaines' },
  { id: 'panini', name: 'Panini', iconName: 'Sandwich', description: 'Paninis croustillants chauds' },
  { id: 'pasticcio', name: 'Pasticcio', iconName: 'Layers', description: 'Pasticcio façon bolognese et fromage' },
  { id: 'gratine', name: 'Gratiné', iconName: 'FlameKindling', description: 'Gratinés savoureux au four' },
  { id: 'hamburger', name: 'Hamburger', iconName: 'Burger', description: 'Burgers gourmets au bœuf et poulet' },
  { id: 'salade', name: 'Salade', iconName: 'Salad', description: 'Salades fraîches et équilibrées' },
  { id: 'boissons', name: 'Boissons', iconName: 'CupSoda', description: 'Jus frais, canettes et eaux' },
  { id: 'menus', name: 'Menus', iconName: 'Sparkles', description: 'Formules complètes avec boissons' },
  { id: 'extra-box', name: 'Extra Box', iconName: 'Package', description: 'Box gourmandes à partager' },
  { id: 'sandwich', name: 'Sandwich', iconName: 'Cookie', description: 'Sandwiches traditionnels' },
  { id: 'pizza', name: 'Pizza', iconName: 'Pizza', description: 'Pizzas au feu de bois S / G' },
];
