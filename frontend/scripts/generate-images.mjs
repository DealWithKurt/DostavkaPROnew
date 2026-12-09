import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const outDir = join(root, 'public', 'images', 'products');
mkdirSync(outDir, { recursive: true });

const palettes = {
  'Молочные продукты': ['#EAF5FF', '#CFE7FF', '#0B63CE'],
  'Овощи и фрукты': ['#EFFBF1', '#D2F3D9', '#137A3B'],
  'Мясо и птица': ['#FFF2EE', '#FFD9CF', '#B4432F'],
  Напитки: ['#ECF7FF', '#D0ECFF', '#0A6E9E'],
  Бакалея: ['#FFFAEA', '#FFEDC2', '#8A6116'],
  Сладости: ['#FFF1F7', '#FFD8E8', '#A83A6B'],
  'Хлеб и выпечка': ['#FFF7EA', '#FFE5C2', '#8D5A1C'],
  Заморозка: ['#EFF6FF', '#D8E9FF', '#245FA8'],
};

const products = [
  ['milk', '🥛', 'Молоко «Домик в деревне»', 'Молочные продукты'],
  ['kefir', '🥛', 'Кефир «Простоквашино»', 'Молочные продукты'],
  ['tvorog', '🥣', 'Творог «Савушкин»', 'Молочные продукты'],
  ['cheese', '🧀', 'Сыр «Российский»', 'Молочные продукты'],
  ['yogurt', '🍓', 'Йогурт греческий с ягодами', 'Молочные продукты'],
  ['butter', '🧈', 'Масло сливочное', 'Молочные продукты'],
  ['apples', '🍎', 'Яблоки Гала', 'Овощи и фрукты'],
  ['bananas', '🍌', 'Бананы', 'Овощи и фрукты'],
  ['tomatoes', '🍅', 'Помидоры черри', 'Овощи и фрукты'],
  ['cucumbers', '🥒', 'Огурцы гладкие', 'Овощи и фрукты'],
  ['potatoes', '🥔', 'Картофель молодой', 'Овощи и фрукты'],
  ['carrots', '🥕', 'Морковь', 'Овощи и фрукты'],
  ['oranges', '🍊', 'Апельсины', 'Овощи и фрукты'],
  ['strawberries', '🍓', 'Клубника', 'Овощи и фрукты'],
  ['chicken-breast', '🍗', 'Куриная грудка', 'Мясо и птица'],
  ['beef-mince', '🥩', 'Фарш говяжий', 'Мясо и птица'],
  ['beef-steak', '🥩', 'Стейк из говядины', 'Мясо и птица'],
  ['sausages', '🌭', 'Сосиски молочные', 'Мясо и птица'],
  ['turkey', '🦃', 'Индейка филе', 'Мясо и птица'],
  ['coffee', '☕', 'Кофе зерновой Arabica', 'Напитки'],
  ['tea', '🍵', 'Чай чёрный листовой', 'Напитки'],
  ['orange-juice', '🧃', 'Апельсиновый сок', 'Напитки'],
  ['water', '💧', 'Вода питьевая', 'Напитки'],
  ['lemonade', '🥤', 'Лимонад «Дюшес»', 'Напитки'],
  ['spaghetti', '🍝', 'Макароны спагетти', 'Бакалея'],
  ['rice', '🍚', 'Рис басмати', 'Бакалея'],
  ['buckwheat', '🌾', 'Гречка ядрица', 'Бакалея'],
  ['olive-oil', '🫒', 'Масло оливковое', 'Бакалея'],
  ['honey', '🍯', 'Мёд цветочный', 'Бакалея'],
  ['chocolate', '🍫', 'Шоколад тёмный', 'Сладости'],
  ['cookies', '🍪', 'Печенье овсяное', 'Сладости'],
  ['ice-cream', '🍨', 'Мороженое пломбир', 'Сладости'],
  ['bread', '🍞', 'Хлеб бородинский', 'Хлеб и выпечка'],
  ['baguette', '🥖', 'Багет французский', 'Хлеб и выпечка'],
  ['croissants', '🥐', 'Круассаны с маслом', 'Хлеб и выпечка'],
  ['dumplings', '🥟', 'Пельмени домашние', 'Заморозка'],
  ['pancakes', '🥞', 'Блинчики с творогом', 'Заморозка'],
  ['vegetables-frozen', '🥦', 'Овощная смесь', 'Заморозка'],
];

const escapeXml = (text) =>
  text.replace(/[<>&'"]/g, (char) => ({
    '<': '&lt;',
    '>': '&gt;',
    '&': '&amp;',
    "'": '&apos;',
    '"': '&quot;',
  })[char]);

for (const [slug, emoji, name, category] of products) {
  const [light, dark, accent] = palettes[category];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" role="img" aria-label="${escapeXml(name)}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${light}"/>
      <stop offset="1" stop-color="${dark}"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="45%" r="55%">
      <stop offset="0" stop-color="#ffffff" stop-opacity=".85"/>
      <stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="800" height="600" fill="url(#bg)"/>
  <circle cx="690" cy="70" r="170" fill="#ffffff" opacity=".28"/>
  <circle cx="95" cy="545" r="190" fill="#ffffff" opacity=".22"/>
  <circle cx="710" cy="540" r="80" fill="${accent}" opacity=".07"/>
  <ellipse cx="400" cy="305" rx="250" ry="210" fill="url(#glow)"/>
  <text x="400" y="340" font-size="250" text-anchor="middle" dominant-baseline="middle"
        font-family="Segoe UI Emoji, Apple Color Emoji, Noto Color Emoji, sans-serif">${emoji}</text>
  <g opacity=".8">
    <circle cx="92" cy="92" r="5" fill="${accent}"/>
    <circle cx="118" cy="92" r="5" fill="${accent}"/>
    <circle cx="144" cy="92" r="5" fill="${accent}"/>
    <circle cx="92" cy="118" r="5" fill="${accent}"/>
    <circle cx="118" cy="118" r="5" fill="${accent}"/>
    <circle cx="92" cy="144" r="5" fill="${accent}"/>
  </g>
</svg>`;
  writeFileSync(join(outDir, `${slug}.svg`), svg, 'utf8');
}

const placeholder = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" role="img" aria-label="Изображение товара">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#F2F6FC"/>
      <stop offset="1" stop-color="#E1EAF7"/>
    </linearGradient>
  </defs>
  <rect width="800" height="600" fill="url(#bg)"/>
  <circle cx="680" cy="90" r="160" fill="#ffffff" opacity=".5"/>
  <text x="400" y="330" font-size="220" text-anchor="middle" dominant-baseline="middle"
        font-family="Segoe UI Emoji, Apple Color Emoji, Noto Color Emoji, sans-serif">🛍️</text>
  <text x="400" y="535" font-size="26" text-anchor="middle" fill="#7A8BA6"
        font-family="Manrope, Segoe UI, sans-serif" letter-spacing="2">ДОСТАВКАПРО</text>
</svg>`;

writeFileSync(join(outDir, 'placeholder.svg'), placeholder, 'utf8');
console.log(`Generated ${products.length + 1} product images in ${outDir}`);
