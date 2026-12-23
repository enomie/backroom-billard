/**
 * The voice of the singer, live: WebRTC, directly from the singer's browser to each listener. The database only passes on
 * the messages that set the connections up. It sounds from the microphone in the room. Push to sing: the track is only on
 * while the singer holds the key or the button. See _docs/microphone.md.
 */
import { getAudioContext, getMasterNode, createSoundPanner } from "./audio.js";
import * as C from "./mic-constants.js";

const HELLO = 0;
const OFFER = 1;
const ANSWER = 2;
const ICE = 3;
const VOLUME_KEY = "voice-volume";

/**
 * @param {(to: string, session: number, kind: number, data: string) => void} send — a message to another guest
 * @param {() => void} onNoMicrophone — I am the singer and the browser gives me no microphone
 */
export function createVoice(send, onNoMicrophone) {
  let at = null; // { session, singer, mine } while somebody stands at the microphone
  let capture = null; // my stream (I am the singer), as a promise
  let talking = false; // the singer holds the key
  const peers = new Map(); // guest → { pc, queue, ice, timer, stop }
  let retry = 0;
  let retries = 0;
  let volume = Number(localStorage.getItem(VOLUME_KEY) ?? 1); // of the others' voice, only for me
  let output = null; // the level of what I hear

  /** A connection with one guest; what comes for it is handled one after the other. */
  function connect(guest) {
    close(guest);
    const { session } = at;
    const pc = new RTCPeerConnection({ iceServers: C.VOICE_ICE_SERVERS });
    const peer = { pc, queue: Promise.resolve(), ice: [], timer: 0, stop: null };
    const found = [];
    pc.onicecandidate = ({ candidate }) => {
      if (!candidate) return;
      found.push(candidate.toJSON());
      peer.timer ||= window.setTimeout(() => {
        peer.timer = 0;
        send(guest, session, ICE, JSON.stringify(found.splice(0)));
      }, C.VOICE_ICE_BATCH_MS);
    };
    peers.set(guest, peer);
    return peer;
  }

  function close(guest) {
    const peer = peers.get(guest);
    if (!peer) return;
    window.clearTimeout(peer.timer);
    peer.stop?.();
    peer.pc.close();
    peers.delete(guest);
  }

  function stopAll() {
    window.clearTimeout(retry);
    for (const guest of [...peers.keys()]) close(guest);
    capture?.then((stream) => stream?.getTracks().forEach((track) => track.stop())); // the microphone is really off
    capture = null;
  }

  function startCapture() {
    const wanted = navigator.mediaDevices?.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 } });
    capture = (wanted ?? Promise.reject(new Error("no media devices"))).then(
      (stream) => {
        for (const track of stream.getAudioTracks()) {
          track.contentHint = "music";
          track.enabled = talking;
        }
        return stream;
      },
      (error) => {
        console.warn("[Backroom Billard] no microphone:", error);
        onNoMicrophone();
        return null;
      }
    );
  }

  /** Ask the singer for a connection; ask again while there is none. */
  function hello() {
    window.clearTimeout(retry);
    if (!at || at.mine || volume <= 0) return; // (with the voice off I do not connect at all)
    send(at.singer, at.session, HELLO, "");
    const pause = C.VOICE_RETRY_SECONDS[Math.min(retries++, C.VOICE_RETRY_SECONDS.length - 1)];
    retry = window.setTimeout(() => {
      if (peers.get(at?.singer)?.pc.connectionState !== "connected") hello();
    }, pause * 1000);
  }

  /** The stream of the singer: out of the microphone in the room. Returns how to end it. */
  function play(stream) {
    const audio = getAudioContext();
    if (!audio) return null;
    // (Chrome lets a remote stream run through Web Audio only if a media element holds it too)
    const element = new Audio();
    element.muted = true;
    element.srcObject = stream;
    element.play().catch(() => {});
    const source = audio.createMediaStreamSource(stream);
    output = audio.createGain();
    output.gain.value = C.VOICE_GAIN * volume;
    const panner = createSoundPanner(audio, [C.MIC_X, C.MIC_HEAD_Y, C.MIC_Z]);
    source.connect(output).connect(panner).connect(getMasterNode());
    return () => {
      source.disconnect();
      panner.disconnect();
      element.srcObject = null;
    };
  }

  async function handle(from, kind, data) {
    if (at.mine) {
      if (kind === HELLO) {
        if (!peers.has(from) && peers.size >= C.VOICE_MAX_LISTENERS) return;
        const stream = await capture;
        if (!stream || !at?.mine) return;
        const { session } = at;
        const { pc } = connect(from);
        for (const track of stream.getAudioTracks()) pc.addTrack(track, stream);
        const sender = pc.getSenders()[0];
        await pc.setLocalDescription(await pc.createOffer());
        send(from, session, OFFER, pc.localDescription.sdp);
        const parameters = sender.getParameters();
        if (parameters.encodings?.[0]) {
          parameters.encodings[0].maxBitrate = C.VOICE_BITRATE;
          sender.setParameters(parameters).catch(() => {});
        }
        return;
      }
    } else {
      if (from !== at.singer) return;
      if (kind === OFFER) {
        const { session } = at;
        const peer = connect(from);
        peer.pc.ontrack = ({ streams }) => {
          peer.stop?.();
          peer.stop = play(streams[0]);
          retries = 0;
        };
        await peer.pc.setRemoteDescription({ type: "offer", sdp: data });
        await peer.pc.setLocalDescription(await peer.pc.createAnswer());
        send(from, session, ANSWER, peer.pc.localDescription.sdp);
        for (const candidate of peer.ice.splice(0)) await peer.pc.addIceCandidate(candidate);
        return;
      }
    }
    const peer = peers.get(from);
    if (!peer) return;
    if (kind === ANSWER) {
      await peer.pc.setRemoteDescription({ type: "answer", sdp: data });
      for (const candidate of peer.ice.splice(0)) await peer.pc.addIceCandidate(candidate);
    } else if (kind === ICE) {
      const candidates = JSON.parse(data);
      if (!peer.pc.remoteDescription) peer.ice.push(...candidates);
      else for (const candidate of candidates) await peer.pc.addIceCandidate(candidate);
    }
  }

  let queue = Promise.resolve();
  return {
    /** Who stands at the microphone: { session, singer, mine }, or null. */
    update(next) {
      if (next && at && next.session === at.session && next.singer === at.singer) return;
      stopAll();
      at = next;
      retries = 0;
      if (at?.mine) startCapture();
      else hello();
    },
    /** The singer holds the key (heard) or lets go (silent). */
    setTalking(on) {
      talking = on;
      capture?.then((stream) => stream?.getAudioTracks().forEach((track) => (track.enabled = talking)));
    },
    /** A message from another guest (of an older session: nothing). */
    signal({ from, session, kind, data }) {
      queue = queue.then(() => (at && session === at.session ? handle(from, kind, data) : null)).catch((error) => console.warn("[Backroom Billard] voice:", error));
    },
    getVolume: () => volume,
    /** How loud I hear the singer (0…1); at 0 there is no connection. */
    setVolume(value) {
      const was = volume;
      volume = value;
      localStorage.setItem(VOLUME_KEY, String(value));
      if (output) output.gain.value = C.VOICE_GAIN * value;
      if (!at || at.mine) return;
      if (value <= 0) {
        window.clearTimeout(retry);
        close(at.singer);
      } else if (was <= 0) hello();
    },
  };
}
