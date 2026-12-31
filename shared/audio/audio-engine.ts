import { readStored, writeStored } from '../utilities/storage';
import { whenIdle } from '../utilities/timing';
import { effectBuffer, effectNames, playEffect, type EffectName } from './effects';
import type { GameAudio } from './game-audio';
import { instruments } from './instruments';
import { silentLoop, startLoop } from './loops';
import { getRecording, type Recording } from './recording';
import { noteToFrequency, type Song } from './score';
import { createRoom } from './voices';

export interface AudioEngine extends GameAudio {
  /** Browsers only allow sound after a tap. Call this inside the tap handler. */
  unlock(): void;
  /** Load a song and record the effects ahead of time. Allowed before the first tap. */
  prepare(song: Song, effects?: readonly EffectName[]): void;
  readonly muted: boolean;
  setMuted(muted: boolean): void;
  setPaused(paused: boolean): void;
}

const MUSIC_LEVEL = 0.42;
/** How much of a single note rings in the room. */
const NOTE_ECHO = 0.7;
/** After the seal is broken, the ticket lies still for a while. That is the best moment to build the room. */
const ROOM_AFTER_MS = 2600;

export function createAudioEngine(): AudioEngine {
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let musicBus: GainNode | null = null;
  let effectBus: GainNode | null = null;
  let room: ConvolverNode | null = null;
  let noteEcho: GainNode | null = null;
  let muted = readStored('muted', false);
  let wanted: Song | null = null;
  let wantedVolume = 1;
  let playing: { song: Song; source: AudioBufferSourceNode; gain: GainNode } | null = null;
  const songs = new Map<Song, Promise<Recording>>();
  let preparing: Promise<void> = Promise.resolve();

  const recording = (song: Song): Promise<Recording> => {
    const known = songs.get(song);
    if (known) return known;
    const next = getRecording(song);
    songs.set(song, next);
    return next;
  };

  const applyMute = (): void => {
    if (ctx && master) master.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.04);
  };

  const fadeOut = (): void => {
    if (!ctx || !playing) return;
    playing.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.35);
    playing.source.stop(ctx.currentTime + 2);
    playing = null;
  };

  const syncMusic = async (): Promise<void> => {
    if (!ctx || !musicBus) return;
    const song = wanted;
    if (playing?.song === song && playing) {
      playing.gain.gain.setTargetAtTime(wantedVolume, ctx.currentTime, 0.3);
      return;
    }
    if (!song) return fadeOut();
    const { buffer, from, to } = await recording(song);
    if (wanted !== song || playing?.song === song || !ctx || !musicBus) return;
    fadeOut();
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.loopStart = from;
    source.loopEnd = to;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.setTargetAtTime(wantedVolume, ctx.currentTime, 0.5);
    source.connect(gain).connect(musicBus);
    source.start(0, from);
    playing = { song, source, gain };
  };

  const quietly = (work: () => void | Promise<void>): void => {
    try {
      Promise.resolve(work()).catch(() => undefined);
    } catch {
      // Sound is a bonus; the game continues without it.
    }
  };

  const build = (): void => {
    ctx = new AudioContext({ latencyHint: 'interactive' });
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 1;
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.ratio.value = 8;
    master.connect(limiter).connect(ctx.destination);
    musicBus = ctx.createGain();
    musicBus.gain.value = MUSIC_LEVEL;
    musicBus.connect(master);
    effectBus = ctx.createGain();
    effectBus.gain.value = 0.8;
    effectBus.connect(master);
    setTimeout(() => whenIdle(() => quietly(openRoom)), ROOM_AFTER_MS);
  };

  /** The one room in which notes and effects ring. */
  const openRoom = (): void => {
    if (!ctx || !effectBus || room) return;
    room = createRoom(ctx, 2);
    room.connect(effectBus);
    noteEcho = ctx.createGain();
    noteEcho.gain.value = NOTE_ECHO;
    noteEcho.connect(room);
  };

  return {
    get muted() {
      return muted;
    },
    unlock: () =>
      quietly(async () => {
        if (!ctx) build();
        await ctx?.resume();
        await syncMusic();
      }),
    prepare(song, effects = effectNames) {
      // One thing after the other, with a rest in between: a game may already be running.
      preparing = preparing.then(async () => {
        await recording(song);
        for (const name of effects) {
          await new Promise<void>((resolve) => whenIdle(resolve, 300));
          await effectBuffer(name);
        }
      }).catch(() => undefined);
    },
    setMuted(value) {
      muted = value;
      writeStored('muted', value);
      applyMute();
    },
    setPaused: (paused) => quietly(() => (paused ? ctx?.suspend() : ctx?.resume())),
    play: (name, options = {}) =>
      quietly(async () => {
        if (ctx && effectBus && !muted) await playEffect(ctx, effectBus, () => room, name, options);
      }),
    note: (name, options = {}) =>
      quietly(() => {
        if (!ctx || !effectBus || muted) return;
        openRoom();
        const send = ctx.createGain();
        send.connect(effectBus);
        if (noteEcho) send.connect(noteEcho);
        const play = instruments[options.instrument ?? 'musicBox'];
        play(ctx, send, ctx.currentTime + (options.delay ?? 0), noteToFrequency(name), options.seconds ?? 1, options.strength ?? 0.8);
      }),
    loop: (name) => (ctx && effectBus ? startLoop(ctx, effectBus, name) : silentLoop),
    music(song, volume = 1) {
      wanted = song;
      wantedVolume = volume;
      quietly(syncMusic);
    },
  };
}
