# `src/` — directory tree

_Generated automatically by `_Scripts/_BACKUP/backup.mjs` (2026-12-23T13:37:40.083Z)._

```
src/
├── beat-studio/
│   ├── audio/
│   │   ├── drumfits.js
│   │   ├── genrepresets.js
│   │   └── presets.js
│   ├── synth2/
│   │   ├── draw.js
│   │   ├── dsp.js
│   │   ├── effects.js
│   │   ├── params.js
│   │   ├── resonators.js
│   │   └── worklet.js
│   ├── kits.js
│   ├── midiin.js
│   ├── README.md
│   └── report.js
├── i18n/
│   ├── locales/
│   │   ├── de.js
│   │   └── en.js
│   ├── flags.js
│   └── index.js
├── module_bindings/
│   ├── types/
│   │   ├── procedures.ts
│   │   └── reducers.ts
│   ├── aim_table.ts
│   ├── ball_table.ts
│   ├── bass_table.ts
│   ├── bid_table.ts
│   ├── buy_reducer.ts
│   ├── chat_table.ts
│   ├── check_timeouts_reducer.ts
│   ├── chess_again_reducer.ts
│   ├── chess_leave_reducer.ts
│   ├── chess_move_reducer.ts
│   ├── chess_sit_reducer.ts
│   ├── chess_table.ts
│   ├── clear_say_reducer.ts
│   ├── create_account_reducer.ts
│   ├── drums_table.ts
│   ├── end_shot_reducer.ts
│   ├── enter_reducer.ts
│   ├── game_table.ts
│   ├── hand_table.ts
│   ├── heartbeat_reducer.ts
│   ├── index.ts
│   ├── join_room_reducer.ts
│   ├── kit_table.ts
│   ├── leave_bass_reducer.ts
│   ├── leave_drums_reducer.ts
│   ├── leave_piano_reducer.ts
│   ├── leave_place_reducer.ts
│   ├── leave_table_reducer.ts
│   ├── lobby_table.ts
│   ├── piano_table.ts
│   ├── place_bid_reducer.ts
│   ├── place_table.ts
│   ├── play_reducer.ts
│   ├── played_table.ts
│   ├── player_table.ts
│   ├── pocket_table.ts
│   ├── presence_table.ts
│   ├── push_chunk_reducer.ts
│   ├── radio_table.ts
│   ├── ranking_table.ts
│   ├── refresh_ranking_reducer.ts
│   ├── say_reducer.ts
│   ├── set_aim_reducer.ts
│   ├── set_hand_reducer.ts
│   ├── set_kit_reducer.ts
│   ├── set_presence_reducer.ts
│   ├── set_radio_reducer.ts
│   ├── set_ready_reducer.ts
│   ├── set_stake_reducer.ts
│   ├── shot_chunk_table.ts
│   ├── shot_table.ts
│   ├── sit_bass_reducer.ts
│   ├── sit_drums_reducer.ts
│   ├── sit_piano_reducer.ts
│   ├── sit_place_reducer.ts
│   ├── stake_table.ts
│   ├── standing_table.ts
│   ├── take_seat_reducer.ts
│   ├── take_shot_reducer.ts
│   ├── turn_table.ts
│   ├── types.ts
│   └── withdraw_bid_reducer.ts
├── account-key.js
├── ashtray-constants.js
├── ashtray.js
├── ceiling-fan-constants.js
├── ceiling-fan.js
├── coat-stand-constants.js
├── coat-stand.js
├── atmosphere.js
├── audio.js
├── backbar.js
├── ball-constants.js
├── ball-reflection.js
├── ball-texture.js
├── balls.js
├── bar-constants.js
├── bar-lamps.js
├── bar.js
├── bass-constants.js
├── bass-body.js
├── bass-sound.js
├── bass.js
├── billard.js
├── bottles-constants.js
├── bottles.js
├── candle-constants.js
├── candle.js
├── carried.js
├── ceiling-lamps.js
├── chat-box.js
├── chess-game.js
├── chess-pieces.js
├── chess-table-constants.js
├── chess-table.js
├── cigarette-constants.js
├── cigarette-pack.js
├── cigarettes.js
├── coin-box.js
├── collision-sounds.js
├── country-list.js
├── csg-brush.js
├── cue-constants.js
├── cue-model.js
├── cup-sounds.js
├── debug-camera.js
├── debug-flags.js
├── door-constants.js
├── door.js
├── drink-menu.js
├── drink-sounds.js
├── drinking.js
├── drums-constants.js
├── drums-sound.js
├── drums.js
├── entry.js
├── exhale.js
├── face-ball-constants.js
├── face-ball.js
├── face.js
├── felt-constants.js
├── felt-texture.js
├── fullscreen.js
├── furniture-constants.js
├── furniture.js
├── drum-model.js      (look of the drum kit: shells, heads, hardware, cymbals)
├── seating-constants.js
├── seating.js         (green leather, round cushion, bar stool)
├── glasses-constants.js
├── glasses.js
├── glow.js
├── lighter-constants.js
├── lighter-sounds.js
├── lighter.js
├── multiplayer-constants.js
├── multiplayer.js
├── name-rules.js
├── neon-sign-constants.js
├── neon-sign.js
├── noise-glsl.js
├── perf-hud.js
├── physics-constants.js
├── physics-rapier.js
├── physics-world.js
├── piano-constants.js
├── piano-sound.js
├── piano.js
├── pictures-constants.js
├── pictures.js
├── pictures/
├── place-kits.js
├── places-constants.js
├── places.js
├── player-constants.js
├── player-state.js
├── pocket-spec.js
├── profile-store.js
├── radio-audio.js
├── radio-constants.js
├── radio-metadata.js
├── radio.js
├── ranking-constants.js
├── ranking-panel.js
├── rolling-sound.js
├── room-constants.js
├── room-notices.js
├── room.js
├── seats.js
├── settings.js
├── shop-constants.js
├── shot-replay.js
├── shot-sounds.js
├── smoke-light.js
├── smoke-sounds.js
├── smoke.js
├── smoking.js
├── sound-constants.js
├── stake-constants.js
├── stake-window.js
├── start-screen.js
├── structure.md
├── synth-engine.js
├── synth-utils.js
├── table-blueprint.js
├── table-constants.js
├── table-csg.js
├── wall-lamp-light.js
├── wall-lamp-places.js
├── wall-lamps.js
├── wallet.js
├── welcome-screen.js
└── wood.js
```

# `public/` — directory tree

```
public/
├── flags/
│   ├── ar.svg
│   ├── at.svg
│   ├── au.svg
│   ├── be.svg
│   ├── br.svg
│   ├── ca.svg
│   ├── ch.svg
│   ├── co.svg
│   ├── cz.svg
│   ├── de.svg
│   ├── dk.svg
│   ├── ee.svg
│   ├── es.svg
│   ├── fi.svg
│   ├── fr.svg
│   ├── gb.svg
│   ├── gr.svg
│   ├── hr.svg
│   ├── hu.svg
│   ├── ie.svg
│   ├── il.svg
│   ├── it.svg
│   ├── jp.svg
│   ├── kr.svg
│   ├── mx.svg
│   ├── my.svg
│   ├── nl.svg
│   ├── no.svg
│   ├── nz.svg
│   ├── pe.svg
│   ├── ph.svg
│   ├── pl.svg
│   ├── pt.svg
│   ├── ro.svg
│   ├── se.svg
│   ├── sg.svg
│   ├── si.svg
│   ├── sk.svg
│   ├── th.svg
│   ├── tw.svg
│   ├── us.svg
│   └── za.svg
└── fonts/
    ├── LICENSE-Limelight.txt
    ├── LICENSE-Roboto.txt
    ├── limelight-400-title.woff2
    ├── roboto-latin-ext-wdth.woff2
    └── roboto-latin-wdth.woff2
```
