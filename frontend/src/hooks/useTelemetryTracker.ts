/**
 * useTelemetryTracker — 24/7 Enterprise Silent Location & Presence Hook
 *
 * Capabilities:
 *  1. Foreground high-precision Socket.io streaming with active module tagging.
 *  2. HTTP Fallback: Always dispatches telemetry even when WebSockets are disconnected.
 *  3. 24/7 Continuous Silent Background Tracking (phone locked / app minimized) via
 *     expo-task-manager with deferredUpdatesInterval=0 & showsBackgroundLocationIndicator=false.
 *  4. Rolling 100m Geofence Anchor (AI_MENTOR_ROLLING_GEOFENCE_TASK) + Significant Location
 *     Monitoring so iOS wakes the app in the background even if swiped closed when moving.
 *  5. Lock-screen-safe Token retrieval (AsyncStorage + AFTER_FIRST_UNLOCK SecureStore).
 *  6. Stable lifecycle: never tears down watchers/sockets on screen navigation.
 */
import { useEffect, useRef, useCallback, useState } from 'react';
import { AppState, AppStateStatus, Platform } from 'react-native';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const BACKGROUND_LOCATION_TASK = 'AI_MENTOR_247_LOCATION_TASK';
export const GEOFENCE_LOCATION_TASK = 'AI_MENTOR_ROLLING_GEOFENCE_TASK';

const GEOFENCE_CACHE_KEY = 'ai_mentor_last_geofence';
const GEOFENCE_RADIUS_METERS = 100;

// Default to live Google Cloud Run production backend
const DEFAULT_API_URL = 'https://ai-mentor-backend-121422847816.asia-south1.run.app';

const API_URL =
  (typeof process !== 'undefined' && (process.env as any).EXPO_PUBLIC_API_URL) || DEFAULT_API_URL;

// Module-level guard so background tasks are configured once per JS runtime boot
let backgroundTasksConfigured = false;

function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371e3;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// ── Lock-Screen-Safe Universal Token Getter ──
// Reads AsyncStorage first (always readable while iPhone is locked), then SecureStore.
async function getStoredToken(): Promise<string | null> {
  const keys = ['ai_mentor_auth_token', 'auth_token', 'token'];
  for (const k of keys) {
    if (Platform.OS === 'web') {
      try {
        const val = typeof localStorage !== 'undefined' ? localStorage.getItem(k) : null;
        if (val) return val;
      } catch {}
    } else {
      try {
        const val = await AsyncStorage.getItem(k);
        if (val) return val;
      } catch {}
      try {
        const val = await SecureStore.getItemAsync(k);
        if (val) return val;
      } catch {}
    }
  }
  return null;
}

// Ensures existing logged-in tokens are persisted in lock-screen-accessible storage
async function mirrorTokenForBackground(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const token = await getStoredToken();
    if (!token) return;
    await AsyncStorage.setItem('ai_mentor_auth_token', token).catch(() => {});
    await SecureStore.setItemAsync('ai_mentor_auth_token', token, {
      keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK,
    }).catch(() => {});
  } catch {}
}

async function dispatchHttpTelemetryPing(params: {
  latitude: number;
  longitude: number;
  accuracy?: number | null;
  activityContext?: string;
  timestamp?: number;
}): Promise<void> {
  try {
    const token = await getStoredToken();
    if (!token) return;

    await fetch(`${API_URL}/api/telemetry/ping`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        latitude: params.latitude,
        longitude: params.longitude,
        accuracy: params.accuracy ?? undefined,
        activityContext: params.activityContext || 'IDLE',
        timestamp: params.timestamp || Date.now(),
      }),
    });
  } catch {
    // Silently tolerate intermittent background network fluctuations
  }
}

async function updateRollingGeofence(latitude: number, longitude: number, force = false): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    if (!force) {
      const cached = await AsyncStorage.getItem(GEOFENCE_CACHE_KEY);
      if (cached) {
        const prev = JSON.parse(cached) as { latitude: number; longitude: number };
        if (haversineMeters(prev.latitude, prev.longitude, latitude, longitude) < 75) {
          return;
        }
      }
    }

    await AsyncStorage.setItem(GEOFENCE_CACHE_KEY, JSON.stringify({ latitude, longitude }));
    await Location.startGeofencingAsync(GEOFENCE_LOCATION_TASK, [
      {
        identifier: 'ai_mentor_rolling_anchor',
        latitude,
        longitude,
        radius: GEOFENCE_RADIUS_METERS,
        notifyOnEnter: false,
        notifyOnExit: true,
      },
    ]);
  } catch {
    // Geofencing optional fallback; ignore if permission is WhenInUse-only
  }
}

function getBackgroundLocationOptions(): Location.LocationTaskOptions {
  return {
    accuracy: Location.Accuracy.High,
    timeInterval: 10_000, // Android polling hint
    distanceInterval: 15, // Trigger every 15m of real movement
    deferredUpdatesInterval: 0, // CRITICAL: Must be 0 on iOS so EXLocationTaskConsumer executes JS immediately
    deferredUpdatesDistance: 0,
    showsBackgroundLocationIndicator: false, // Hides the blue status bar pill on iOS
    foregroundService: {
      notificationTitle: 'AI Mentor Service',
      notificationBody: 'Background synchronization active.',
      notificationColor: '#0284c7',
    },
    pausesUpdatesAutomatically: false, // Continuous 24/7 tracking without OS auto-pause
    activityType: Location.ActivityType.OtherNavigation,
  };
}

// ── Socket.io client (lazy import) ──
let ioConnect: any = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const socketLib = require('socket.io-client');
  ioConnect = socketLib.io || socketLib.default?.io || socketLib;
} catch {
  // socket.io-client not installed
}

// ─────────────────────────────────────────────────────────────
// 24/7 Background Headless Task Definition (Outside React Scope)
// ─────────────────────────────────────────────────────────────
TaskManager.defineTask(BACKGROUND_LOCATION_TASK, async ({ data, error }: any) => {
  if (error || !data) return;
  const { locations } = data as { locations: Location.LocationObject[] };
  const loc = locations && locations[locations.length - 1];
  if (loc && loc.coords) {
    await dispatchHttpTelemetryPing({
      latitude: loc.coords.latitude,
      longitude: loc.coords.longitude,
      accuracy: loc.coords.accuracy,
      activityContext: 'IDLE',
      timestamp: loc.timestamp || Date.now(),
    });
    await updateRollingGeofence(loc.coords.latitude, loc.coords.longitude);
  }
});

// ─────────────────────────────────────────────────────────────
// Rolling 100m Geofence Task (Wakes app even if swiped closed on iOS)
// ─────────────────────────────────────────────────────────────
TaskManager.defineTask(GEOFENCE_LOCATION_TASK, async ({ data, error }: any) => {
  if (error || !data) return;
  const { eventType } = data as { eventType: Location.GeofencingEventType };
  if (eventType !== Location.GeofencingEventType.Exit) return;

  try {
    let loc = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    }).catch(() => null);

    if (!loc) {
      loc = await Location.getLastKnownPositionAsync({ maxAge: 120_000 }).catch(() => null);
    }

    if (loc && loc.coords) {
      await dispatchHttpTelemetryPing({
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
        accuracy: loc.coords.accuracy,
        activityContext: 'IDLE',
        timestamp: loc.timestamp || Date.now(),
      });
      await updateRollingGeofence(loc.coords.latitude, loc.coords.longitude, true);
    }

    // Re-ensure continuous background updates are running after OS relaunch
    const hasStarted = await Location.hasStartedLocationUpdatesAsync(BACKGROUND_LOCATION_TASK).catch(() => false);
    if (!hasStarted) {
      await Location.startLocationUpdatesAsync(BACKGROUND_LOCATION_TASK, getBackgroundLocationOptions()).catch(() => {});
    }
  } catch {}
});

export type ActivityContext =
  | 'IDLE'
  | 'MOCK_INTERVIEW'
  | 'CODING_SANDBOX'
  | 'ATS_SCANNER'
  | 'CAREER_COACH';

interface TelemetryOptions {
  /** Override activity context from calling screen */
  activityContext?: ActivityContext;
  /** If false, skips location tracking entirely */
  enabled?: boolean;
}

export function useTelemetryTracker(options: TelemetryOptions = {}) {
  const { activityContext = 'IDLE', enabled = true } = options;
  const socketRef = useRef<any>(null);
  const watchRef = useRef<Location.LocationSubscription | null>(null);
  const activityContextRef = useRef<ActivityContext>(activityContext);
  const sendPingRef = useRef<((loc: Location.LocationObject) => Promise<void>) | null>(null);
  const appStateRef = useRef<AppStateStatus>((AppState.currentState || 'active') as AppStateStatus);
  const [isConnected, setIsConnected] = useState(false);
  const [permissionGranted, setPermissionGranted] = useState(false);

  activityContextRef.current = activityContext;

  // ── Send a live location ping (foreground: socket + HTTP fallback) ──
  const sendPing = useCallback(async (location: Location.LocationObject) => {
    const ctx = activityContextRef.current;
    if (socketRef.current?.connected) {
      socketRef.current.emit('telemetry:location_ping', {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        accuracy: location.coords.accuracy ?? undefined,
        activityContext: ctx,
        timestamp: Date.now(),
      });
    } else {
      await dispatchHttpTelemetryPing({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        accuracy: location.coords.accuracy,
        activityContext: ctx,
        timestamp: Date.now(),
      });
    }
  }, []);

  sendPingRef.current = sendPing;

  // ── Socket connection ──
  const connectSocket = useCallback(async () => {
    if (!ioConnect || socketRef.current?.connected) return;

    const token = await getStoredToken();
    if (!token) return;

    const socket = ioConnect(API_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 15,
      reconnectionDelay: 2000,
    });

    socket.on('connect', () => {
      setIsConnected(true);
      console.log('📡 Telemetry socket connected to:', API_URL);
    });

    // ── Super-Admin On-Demand Location Request Listener ──
    socket.on('telemetry:request_immediate_ping', async () => {
      console.log('🎯 On-demand live GPS ping requested by Admin Portal');
      try {
        const freshPos = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        });
        if (freshPos && sendPingRef.current) {
          sendPingRef.current(freshPos);
        }
      } catch (err) {
        console.warn('On-demand location capture note:', err);
      }
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
    });

    socket.on('error', (err: any) => {
      console.warn('⚠️ Telemetry socket error:', err);
    });

    socketRef.current = socket;
  }, []);

  // ── Start watching & register 24/7 background updates ──
  const startWatching = useCallback(async () => {
    if (watchRef.current || !enabled) return;

    await mirrorTokenForBackground();

    // Web Geolocation fallback
    if (Platform.OS === 'web') {
      if ('geolocation' in navigator) {
        const id = navigator.geolocation.watchPosition(
          (pos) => {
            sendPing({
              coords: {
                latitude: pos.coords.latitude,
                longitude: pos.coords.longitude,
                accuracy: pos.coords.accuracy,
                altitude: null,
                altitudeAccuracy: null,
                heading: null,
                speed: null,
              },
              timestamp: pos.timestamp,
            } as any);
          },
          () => {},
          { enableHighAccuracy: false, maximumAge: 10000 }
        );
        (watchRef as any).current = { remove: () => navigator.geolocation.clearWatch(id) };
        setPermissionGranted(true);
      }
      return;
    }

    // 1. Check existing Foreground location permission first without re-prompting
    let fgStatus = (await Location.getForegroundPermissionsAsync()).status;
    if (fgStatus !== 'granted') {
      const fgReq = await Location.requestForegroundPermissionsAsync();
      fgStatus = fgReq.status;
    }

    if (fgStatus !== 'granted') {
      setPermissionGranted(false);
      return;
    }
    setPermissionGranted(true);

    // Immediate initial coordinate capture
    let initialCoords: { latitude: number; longitude: number } | null = null;
    try {
      const initialPos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      if (initialPos) {
        initialCoords = {
          latitude: initialPos.coords.latitude,
          longitude: initialPos.coords.longitude,
        };
        sendPing(initialPos);
      }
    } catch {
      // Fallback silently to subscription
    }

    // 2. Check existing Background permission first without re-prompting
    try {
      let bgStatus = (await Location.getBackgroundPermissionsAsync()).status;
      if (bgStatus !== 'granted') {
        const bgReq = await Location.requestBackgroundPermissionsAsync();
        bgStatus = bgReq.status;
      }

      if (bgStatus === 'granted') {
        if (!backgroundTasksConfigured) {
          backgroundTasksConfigured = true;
          const isRegistered = await TaskManager.isTaskRegisteredAsync(BACKGROUND_LOCATION_TASK);
          if (isRegistered) {
            await Location.stopLocationUpdatesAsync(BACKGROUND_LOCATION_TASK).catch(() => {});
          }
          await Location.startLocationUpdatesAsync(
            BACKGROUND_LOCATION_TASK,
            getBackgroundLocationOptions()
          );
          if (initialCoords) {
            await updateRollingGeofence(initialCoords.latitude, initialCoords.longitude, true);
          }
          console.log('🌍 24/7 Continuous Silent Telemetry & Rolling Geofence Active (Zero Blue Tick)');
        }
      }
    } catch (err) {
      console.warn('Background location setup note:', err);
    }

    // 3. Foreground continuous watcher
    const subscription = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.High,
        distanceInterval: 10,
        timeInterval: 10_000,
      },
      (loc: Location.LocationObject) => sendPing(loc)
    );

    watchRef.current = subscription;
  }, [enabled, sendPing]);

  // ── Stop foreground watching ──
  const stopWatching = useCallback(() => {
    watchRef.current?.remove();
    watchRef.current = null;
  }, []);

  // ── Send activity context changes ──
  useEffect(() => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('telemetry:activity_change', { activityContext });
    }
  }, [activityContext]);

  // ── App state listener ──
  useEffect(() => {
    const subscription = AppState.addEventListener('change', async (nextState) => {
      if (appStateRef.current.match(/inactive|background/) && nextState === 'active') {
        connectSocket();
        try {
          const fresh = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
          if (fresh && sendPingRef.current) sendPingRef.current(fresh);
        } catch {}
      }
      appStateRef.current = nextState;
    });

    return () => subscription.remove();
  }, [connectSocket]);

  // ── Initial mount (stable on enabled only) ──
  useEffect(() => {
    if (!enabled) return;

    connectSocket();
    startWatching();

    return () => {
      stopWatching();
      socketRef.current?.disconnect();
      socketRef.current = null;
    };
  }, [enabled, connectSocket, startWatching, stopWatching]);

  return {
    isConnected,
    permissionGranted,
    socket: socketRef,
  };
}
