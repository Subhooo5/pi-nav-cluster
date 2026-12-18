/** fetch rejects with a TypeError when the request never reached a server (no network). */
export const isOffline = (e: unknown) => e instanceof TypeError;

export const OFFLINE_TEXT = 'No internet connection';
