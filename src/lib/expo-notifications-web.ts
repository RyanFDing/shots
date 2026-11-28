// What "expo-notifications" resolves to in the web build (metro.config.js). The web has no local notifications
// (reminders go to the person's calendar instead), and importing the real package logs two "not yet fully supported
// on web" warnings on every load. Same names as the calls the app makes; nothing is ever scheduled.
const denied = { status: "denied", granted: false, canAskAgain: false, expires: "never" } as const;

export const SchedulableTriggerInputTypes = { DATE: "date", TIME_INTERVAL: "timeInterval", DAILY: "daily" } as const;
export function setNotificationHandler() {}
export function addNotificationResponseReceivedListener() {
  return { remove() {} };
}
export async function getPermissionsAsync() {
  return denied;
}
export async function requestPermissionsAsync() {
  return denied;
}
export async function scheduleNotificationAsync() {
  return "";
}
export async function cancelScheduledNotificationAsync() {}
export async function cancelAllScheduledNotificationsAsync() {}
export async function getAllScheduledNotificationsAsync() {
  return [];
}
export function getLastNotificationResponse() {
  return null;
}
export function clearLastNotificationResponse() {}
