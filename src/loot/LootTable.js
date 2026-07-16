export const ZOMBIE_LOOT_TABLE = Object.freeze([
  // 골드는 GoldManager가 별도 자동 획득 오브젝트로 생성합니다.
  { itemId: null, weight: 75, min: 0, max: 0 },
  { itemId: 'small_health_potion', weight: 15, min: 1, max: 1 },
  { itemId: 'weapon_parts', weight: 8, min: 1, max: 3 },
  { itemId: 'large_health_potion', weight: 2, min: 1, max: 1 },
])

export function rollLoot(table = ZOMBIE_LOOT_TABLE, random = Math.random) {
  let roll = random() * table.reduce((sum, entry) => sum + entry.weight, 0)
  const entry = table.find((candidate) => ((roll -= candidate.weight) <= 0)) || table.at(-1)
  if (!entry?.itemId) return null
  const quantity = entry.min + Math.floor(random() * (entry.max - entry.min + 1))
  return { itemId: entry.itemId, quantity }
}
