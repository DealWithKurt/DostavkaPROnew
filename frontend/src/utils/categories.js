export const categoryMeta = {
  'Молочные продукты': { emoji: '🥛', tone: 'dairy' },
  'Овощи и фрукты': { emoji: '🥬', tone: 'fresh' },
  'Мясо и птица': { emoji: '🥩', tone: 'meat' },
  'Напитки': { emoji: '🥤', tone: 'drinks' },
  'Бакалея': { emoji: '🌾', tone: 'grocery' },
  'Сладости': { emoji: '🍫', tone: 'sweets' },
  'Хлеб и выпечка': { emoji: '🥖', tone: 'bakery' },
  'Заморозка': { emoji: '❄️', tone: 'frozen' },
};

export const getCategoryMeta = (name) =>
  categoryMeta[name] || { emoji: '🛒', tone: 'other' };

export const popularSearches = ['молоко', 'яблоки', 'куриная грудка', 'кофе', 'хлеб'];
