/**
 * The two bentwood coat stands beside the door, with their jackets and umbrellas (meters). See _docs/look.md.
 * The stand's frame: origin on the floor under the pole, +z into the room; angles in degrees from +z towards +x.
 */
import { ROOM_LENGTH, WAINSCOT_PROTRUSION } from "./room-constants.js";

export const COAT_STAND_WALL_DISTANCE = 0.34;
export const COAT_STAND_Z = ROOM_LENGTH / 2 - WAINSCOT_PROTRUSION - COAT_STAND_WALL_DISTANCE;
export const COAT_STAND_LACQUER = 0x2a120a;

/** Left and right as seen from the room, facing the door (+x is on the left there). */
export const COAT_STANDS = [
  {
    x: 2.15,
    jackets: [{ angle: -80, color: "#b0811f", weave: "cord" }],
    umbrellas: [{ angle: 40, color: 0x121011 }, { angle: 150, color: 0x4a1018 }],
  },
  {
    x: -2.15,
    jackets: [{ angle: 80, color: "#5b3218", weave: "leather" }, { angle: -80, color: "#245058", weave: "tweed" }],
    umbrellas: [{ angle: 20, color: 0x1c3b2a }],
  },
];
