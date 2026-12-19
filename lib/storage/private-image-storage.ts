import "server-only";

/**
 * Provider-neutral private object reader. Implementations must use a private
 * bucket/container, bounded reads and server-only credentials. They must not
 * accept a URL, bucket name, or object key from request parameters.
 */
export interface PrivateImageStorage {
  readPrivateObject(
    storagePath: string,
    maximumBytes: number,
    signal?: AbortSignal,
  ): Promise<Uint8Array>;
}

/** Deliberately unavailable until a storage provider is selected and configured. */
export const unconfiguredPrivateImageStorage: PrivateImageStorage = {
  async readPrivateObject(): Promise<Uint8Array> {
    throw new Error("Private image storage has not been configured.");
  },
};
