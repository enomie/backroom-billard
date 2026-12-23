/**
 * The vintage microphone on its stand in front of the grand piano (meters). The singer stands behind it (−z) and faces
 * the billard table (+z). See _docs/microphone.md.
 */
export const MIC_X = -0.8;
export const MIC_Z = -8.95;

/** Base plate and the socket with its screw ring: radius, height. */
export const MIC_BASE = [0.19, 0.015];
export const MIC_SOCKET = [0.06, 0.07];
/** The pole: radius of the lower and upper tube, where the grip collar sits, its radius and length, the top end. */
export const MIC_POLE_LOWER = 0.012;
export const MIC_POLE_UPPER = 0.008;
export const MIC_GRIP = { y: 0.86, radius: 0.018, length: 0.11 };
export const MIC_POLE_TOP = 1.4;
/** The head: height of its middle, width, height, depth, number of ribs, lean towards the singer (rad). */
export const MIC_HEAD_Y = 1.53;
export const MIC_HEAD = [0.08, 0.12, 0.07];
export const MIC_HEAD_RIBS = 9;
export const MIC_HEAD_LEAN = -0.2;

/** Where the singer stands: this far behind the microphone (−z), the eye height, and the height she looks at 3 m ahead. */
export const MIC_SINGER_BACK = 0.45;
export const MIC_EYE_HEIGHT = 1.66;
export const MIC_LOOK_HEIGHT = 1.5;
/** The free camera this close to the microphone (m, along the floor) is offered to step up. Checked before the piano. */
export const MIC_ENTER_DISTANCE = 0.9;
/** The small round table at the singer's right for glass and cigarettes (offsets from the microphone): x, z, height, radius. */
export const MIC_SIDE_TABLE = [-0.55, -0.1, 0.66, 0.23];
export const MIC_SPOTS = { glass: [-0.06, 0.05], ashtray: [0.08, 0.04], pack: [-0.02, -0.08], lighter: [0.08, -0.08] };

/** The red lamp on the socket while the singer is heard: radius, color. */
export const MIC_LAMP = [0.012, 0xff2a1a];
export const MIC_COLOR_CHROME = 0xd4d8dc;
export const MIC_COLOR_GRILLE = 0x111114;

/** Voice: direct WebRTC connections from the singer to each listener (no relay); STUN only finds the public address. */
export const VOICE_ICE_SERVERS = [{ urls: "stun:stun.cloudflare.com:3478" }];
/** At most this many listeners (the singer uploads once for each), Opus bit rate (bit/s). */
export const VOICE_MAX_LISTENERS = 20;
export const VOICE_BITRATE = 64000;
/** ICE candidates are collected this long before they are sent (ms); a listener without a connection asks again after these pauses (s). */
export const VOICE_ICE_BATCH_MS = 200;
export const VOICE_RETRY_SECONDS = [8, 12, 20, 30];
/** Level of the voice in the room. */
export const VOICE_GAIN = 1.2;
