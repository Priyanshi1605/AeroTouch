import { ZONE_CONFIG } from '../config';

/** Is this point (0 to 1 of the frame) inside the active zone? */
export function inZone(p: { x: number; y: number }, zone = ZONE_CONFIG): boolean {
  return p.x >= zone.x && p.x <= zone.x + zone.w && p.y >= zone.y && p.y <= zone.y + zone.h;
}