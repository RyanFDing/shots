// Small device storage. On iPhone it is the keychain (expo-secure-store); kv.web.ts uses localStorage,
// because expo-secure-store has no web implementation and every reload would lose the session.
export { deleteItemAsync, getItemAsync, setItemAsync } from "expo-secure-store";
