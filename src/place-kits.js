/**
 * The kit of a guest at a chair, bar stool or piano stool: glass, pack, lighter and ashtray of his own, made when he sits down
 * and taken away when he gets up. Same shape as a seat's kit at the billard table (seats.js).
 */
import { PLACE_ASHTRAY_SCALE } from "./places-constants.js";

/**
 * @param {{ glasses: any, packs: any, lighters: any, ashtrays: any, cigarettes: any }} sets
 */
export function createPlaceKits({ glasses, packs, lighters, ashtrays, cigarettes }) {
  return {
    /** `data` = { drink, pack }: what stands there at first (sips and count are set by the caller). */
    make(place, data) {
      const { spots, y, turn } = place;
      const glass = glasses.makePlacedGlass(data.drink, spots.glass[0], y, spots.glass[1]);
      const pack = packs.makePack(data.pack, spots.pack[0], y, spots.pack[1], turn);
      const lighter = lighters.makePlaced(spots.lighter[0], y, spots.lighter[1], turn);
      const slot = ashtrays.makePlaced(spots.ashtray[0], y, spots.ashtray[1], PLACE_ASHTRAY_SCALE);
      return {
        carried: false,
        glass,
        pack,
        lighter,
        glowing: () => cigarettes.glowingIn(slot),
        spawn: () => cigarettes.spawnIn(slot),
        remove() {
          cigarettes.removeSlot(slot);
          glasses.removeCarriedGlass(glass);
          packs.removePack(pack);
          lighters.removeCarried(lighter);
          ashtrays.removePlaced(slot);
        },
      };
    },
  };
}
