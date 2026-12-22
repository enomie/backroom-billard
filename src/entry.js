/**
 * npm entry point: the start and welcome screens. The game (Three.js, Rapier, the game scripts) is only downloaded once a
 * mode is chosen.
 */
import { initI18n } from "./i18n/index.js";
import { waitForConfirmation, removeStartScreen, introDone } from "./start-screen.js";
import { showWelcome, hideWelcome } from "./welcome-screen.js";

initI18n();

/** The most the game waits for the fonts (ms): then it starts with substitute fonts. */
const FONT_WAIT = 1500;

/**
 * Wait for the fonts: text that is drawn into a texture at the start (the B on the door) would
 * otherwise stay in a substitute font for good, and the HUD would jump when Roboto comes late.
 */
async function fontsReady() {
  try {
    await Promise.race([
      Promise.all([document.fonts.load('400 1em "Limelight"', "B"), document.fonts.load('400 1em "Roboto"', "A")]),
      new Promise((resolve) => setTimeout(resolve, FONT_WAIT)),
    ]);
  } catch {
    /* the substitute fonts do */
  }
}

async function boot() {
  try {
    const fonts = fontsReady(); // loads while the game is downloaded
    // Three.js first (the game scripts read it from the window)
    window.THREE = await import("three");
    // then Rapier (colliders are built from the table geometry)
    const mod = await import("@dimforge/rapier3d-simd");
    window.RAPIER = mod.default;
    await import("./table-blueprint.js");
    await fonts;
    return await import("./billard.js");
  } catch (err) {
    console.error("[Backroom Billard] boot failed:", err);
    throw err;
  }
}

/**
 * The way in: the start screen (age) → the welcome screen (mode, account, first drink and first pack) → the game. Nothing
 * of the game is downloaded before a mode is chosen; the choices of the welcome screen are handed to it when it is ready.
 */
async function enter() {
  await waitForConfirmation();
  let game = null;
  const load = () => (game ??= boot());
  const welcome = showWelcome({
    load,
    login: async (spec) => (await load()).loginMulti(spec), // multiplayer: log in
    start: async (choice) => (await load()).startGame(choice),
  }); // appears over the start screen
  removeStartScreen();
  await welcome;
  introDone();
  hideWelcome();
}

enter();
