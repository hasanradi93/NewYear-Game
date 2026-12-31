export interface BlobPicture {
  /** Show a new picture. When several arrive at once, only the latest one counts. */
  show(blob: Promise<Blob>): Promise<void>;
  destroy(): void;
}

/** Shows pictures that were painted on the device, and frees the memory of the one before. */
export function createBlobPicture(image: HTMLImageElement): BlobPicture {
  let latest: Promise<Blob> | null = null;
  let url = '';
  return {
    async show(blob) {
      latest = blob;
      const next = URL.createObjectURL(await blob);
      if (latest !== blob) return URL.revokeObjectURL(next);
      image.src = next;
      if (url) URL.revokeObjectURL(url);
      url = next;
    },
    destroy() {
      latest = null;
      if (url) URL.revokeObjectURL(url);
    },
  };
}
