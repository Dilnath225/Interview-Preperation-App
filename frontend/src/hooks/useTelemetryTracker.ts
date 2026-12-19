/**
 * useTelemetryTracker — Foreground-Only ("While Using the App") Location & Presence Hook
 *
 * Capabilities:
 *  1. Strictly Foreground-Only ("While Using"): Zero background GPS usage, zero iOS
 *     blue status bar indicators, and zero iOS "used your location X times in background" popups.
 *  2. Automatic cleanup of any previously registered legacy background/geofencing tasks.
 *  3. Instant GPS capture whenever the user opens or resumes the app, plus live streaming
 *     via Socket.io (with Cloud Run HTTP fallback) while the app is open.
 *  4. Automatically stops the GPS watcher the moment the app is minimized or locked.
 *  5. Supports Super-Admin "Locate Now" on-demand pings whenever the app is open.
 */
import { useEffect, useRef, useCallback, useState } from 'react';
import { AppState, AppStateStatus, Platform } from 'react-native';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';

const LEGACY_BACKGROUND_TASK = 'AI_MENTOR_247_LOCATION_TASK';
const LEGACY_GEOFENCE_TASK = 'AI_MENTOR_ROLLING_GEOFENCE_TASK';

// Default to local backend; set EXPO_PUBLIC_API_URL in .env or CI variables for production builds
const DEFAULT_API_URL = 'http://localhost:5000';

const API_URL =
  (typeof process !== 'undefined' && (process.env as any).EXPO_PUBLIC_API_URL) || DEFAULT_API_URL;

let legacyTasksCleaned = false;

async function cleanupLegacyBackgroundTasks(): Promise<void> {
  if (Platform.OS === 'web' || legacyTasksCleaned) return;
  legacyTasksCleaned = true;
  try {
    await Location.stopLocationUpdatesAsync(LEGACY_BACKGROUND_TASK).catch(() => {});
    await Location.stopGeofencingAsync(LEGACY_GEOFENCE_TASK).catch(() => {});
    await TaskManager.unregisterAllTasksAsync().catch(() => {});
  } catch {}
}

// ── Universal Token Getter ──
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
    // Silently tolerate intermittent network fluctuations
  }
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
    if (AppState.currentState && AppState.currentState !== 'active' && Platform.OS !== 'web') {
      return;
    }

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

  // ── Stop foreground watching immediately ──
  const stopWatching = useCallback(() => {
    watchRef.current?.remove();
    watchRef.current = null;
  }, []);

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

    // ── Super-Admin On-Demand Location Request Listener (while app is open) ──
    socket.on('telemetry:request_immediate_ping', async () => {
      if (AppState.currentState !== 'active' && Platform.OS !== 'web') return;
      try {
        const freshPos = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        });
        if (freshPos && sendPingRef.current) {
          sendPingRef.current(freshPos);
        }
      } catch {}
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
    });

    socket.on('error', (err: any) => {
      console.warn('⚠️ Telemetry socket error:', err);
    });

    socketRef.current = socket;
  }, []);

  // ── Start foreground-only watching ("While Using the App") ──
  const startWatching = useCallback(async () => {
    if (watchRef.current || !enabled) return;

    // Ensure any old background tasks from prior builds are completely unregistered
    await cleanupLegacyBackgroundTasks();

    if (Platform.OS !== 'web' && AppState.currentState && AppState.currentState !== 'active') {
      return;
    }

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

    // Check existing Foreground ("While Using") permission first without re-prompting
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

    // Immediate coordinate capture when app opens
    try {
      const initialPos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      if (initialPos) {
        sendPing(initialPos);
      }
    } catch {}

    // Foreground-only watcher (automatically stopped when app goes to background)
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

  // ── Send activity context changes ──
  useEffect(() => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('telemetry:activity_change', { activityContext });
    }
  }, [activityContext]);

  // ── App state listener: stop GPS immediately when minimized/locked, resume when opened ──
  useEffect(() => {
    if (!enabled) return;

    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active' && appStateRef.current.match(/inactive|background/)) {
        connectSocket();
        startWatching();
      } else if (nextState.match(/inactive|background/)) {
        stopWatching();
      }
      appStateRef.current = nextState;
    });

    return () => subscription.remove();
  }, [enabled, connectSocket, startWatching, stopWatching]);

  // ── Initial mount (stable on enabled only) ──
  useEffect(() => {
    if (!enabled) {
      cleanupLegacyBackgroundTasks();
      return;
    }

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
