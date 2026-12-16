import { useEffect, useRef, useState } from 'react';
import { supabase, isSupabaseConfigured } from '../services/supabaseClient';
import { playNotificationSound } from '../utils/sound';

export function useRealtimeApplications({ onNewApplication, onAnyChange, soundEnabled = true }) {
  const [connectionStatus, setConnectionStatus] = useState('CONNECTING'); // CONNECTED | CONNECTING | DISCONNECTED
  const [latestNotification, setLatestNotification] = useState(null);
  const soundRef = useRef(soundEnabled);

  useEffect(() => {
    soundRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setConnectionStatus('DISCONNECTED');
      return;
    }

    const channel = supabase
      .channel('admin-applications-realtime')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'applications' },
        (payload) => {
          const newApp = payload.new;
          setLatestNotification(newApp);
          if (soundRef.current) {
            playNotificationSound();
          }
          onNewApplication?.(newApp);
          onAnyChange?.();
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'applications' },
        () => {
          onAnyChange?.();
        }
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'applications' },
        () => {
          onAnyChange?.();
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          setConnectionStatus('CONNECTED');
          // Safe data refresh after reconnection
          onAnyChange?.();
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          setConnectionStatus('DISCONNECTED');
        } else {
          setConnectionStatus('CONNECTING');
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return {
    connectionStatus,
    latestNotification,
    dismissNotification: () => setLatestNotification(null),
  };
}
