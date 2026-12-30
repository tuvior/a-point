import { beef } from './beef';
import { burger } from './burger';
import { fish } from './fish';
import { lamb } from './lamb';
import { pork } from './pork';
import { poultry } from './poultry';
import type { Meat } from './types';

export type { Meat } from './types';

/** In the order of the chips. */
export const meats: readonly Meat[] = [beef, burger, pork, lamb, poultry, fish];

export const meatById = (id: string) => meats.find((m) => m.id === id) ?? meats[0];

/** The doneness this temperature belongs to. */
export function doneness(meat: Meat, t: number): string {
  let name = meat.stops[0].name;
  for (const s of meat.stops) if (t >= s.at - 2) name = s.name;
  return t < meat.stops[0].at - 2 ? `Below ${meat.stops[0].name.toLowerCase()}` : name;
}
