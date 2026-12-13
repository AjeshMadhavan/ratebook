// Stable product IDs keep the icon independent of language and name changes.
const icons = new Map([
  [0, "🍚"], // Basmati Rice
  [1, "🌻"], // Sunflower Oil
  [2, "🫘"], // Toor Dal
  [3, "🌾"], // Whole Wheat Flour
  [4, "🥛"], // Full Cream Milk
  [5, "🧅"], // Red Onion
  [6, "🍅"], // Tomato
  [7, "🥥"], // Coconut Oil
  [8, "🥔"], // Potato
]);
export function getProductIcon(id) {
  return icons.get(id)?.trim();
}
