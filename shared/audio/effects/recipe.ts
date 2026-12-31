/** A sound effect written as code. It is recorded once per visit and then simply played back. */
export interface EffectRecipe {
  readonly seconds: number;
  /** Amount of room echo, 0..1. */
  readonly room?: number;
  build(ctx: BaseAudioContext, out: AudioNode): void;
}
