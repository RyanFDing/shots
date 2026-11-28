// The web side of kv.ts: localStorage, which survives reloads and Add to Home Screen.
// Every call is async and rejects when storage is blocked (private mode, disabled site data), like SecureStore does.
const store = () => {
  if (typeof localStorage === "undefined") throw new Error("Storage is not available");
  return localStorage;
};

export async function getItemAsync(key: string): Promise<string | null> {
  return store().getItem(key);
}

export async function setItemAsync(key: string, value: string): Promise<void> {
  store().setItem(key, value);
}

export async function deleteItemAsync(key: string): Promise<void> {
  store().removeItem(key);
}
