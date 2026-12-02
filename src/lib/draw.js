import { DECK } from '../data/deck';

/** 从牌堆中不放回地抽取若干张，并为每张牌随机决定正逆位。 */
export function drawCards(count = 3) {
  const pool = [...DECK];
  const drawn = [];
  const n = Math.min(count, pool.length);

  for (let i = 0; i < n; i += 1) {
    const index = Math.floor(Math.random() * pool.length);
    const [card] = pool.splice(index, 1);
    drawn.push({
      tarot: card.key,
      name: card.name,
      element: card.element,
      upright: Math.random() < 0.5,
    });
  }

  return drawn;
}
