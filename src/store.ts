import * as SecureStore from 'expo-secure-store';
import Storage from 'expo-sqlite/kv-store';

export const DEFAULT_URL = 'https://halim99-n8n.hf.space/webhook/halim-app';
export const KEY_HEADER = 'X-App-Key';

export async function getUrl(): Promise<string> {
  return (await Storage.getItem('apiUrl')) || DEFAULT_URL;
}

export async function setUrl(url: string): Promise<void> {
  await Storage.setItem('apiUrl', url.trim() || DEFAULT_URL);
}

export async function getKey(): Promise<string> {
  return (await SecureStore.getItemAsync('appKey')) || '';
}

export async function setKey(key: string): Promise<void> {
  await SecureStore.setItemAsync('appKey', key.trim());
}

export async function getCache<T>(name: string): Promise<{ at: number; value: T } | null> {
  const raw = await Storage.getItem(`cache:${name}`);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as { at: number; value: T };
  } catch {
    return null;
  }
}

export async function setCache<T>(name: string, value: T): Promise<void> {
  await Storage.setItem(`cache:${name}`, JSON.stringify({ at: Date.now(), value }));
}
