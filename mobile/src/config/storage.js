import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  SERVER_URL: 'truckgo_server_url',
  TOKEN: 'truckgo_token',
};

export async function getServerUrl() {
  return AsyncStorage.getItem(KEYS.SERVER_URL);
}

export async function setServerUrl(url) {
  if (url) await AsyncStorage.setItem(KEYS.SERVER_URL, url);
  else await AsyncStorage.removeItem(KEYS.SERVER_URL);
}

export async function getToken() {
  return AsyncStorage.getItem(KEYS.TOKEN);
}

export async function setToken(token) {
  if (token) await AsyncStorage.setItem(KEYS.TOKEN, token);
  else await AsyncStorage.removeItem(KEYS.TOKEN);
}

export { KEYS };
