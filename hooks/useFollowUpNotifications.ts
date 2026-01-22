'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { isToday, isPast, format } from 'date-fns';

interface FollowUpNotification {
  id: string;
  caller_name: string | null;
  followup_at: string;
  count: number;
}

export function useFollowUpNotifications() {
  const { profile } = useAuth();
  const [notifications, setNotifications] = useState<FollowUpNotification | null>(null);
  const [permission, setPermission] = useState<NotificationPermission>('default');

  useEffect(() => {
    // Request notification permission
    if ('Notification' in window) {
      setPermission(Notification.permission);
      
      if (Notification.permission === 'default') {
        Notification.requestPermission().then(setPermission);
      }
    }
  }, []);

  useEffect(() => {
    if (!profile?.organization_id) return;

    const loadNotifications = async () => {
      try {
        const now = new Date();
        const tomorrow = new Date(now);
        tomorrow.setDate(tomorrow.getDate() + 1);
        tomorrow.setHours(23, 59, 59, 999);

        // Get overdue and today's follow-ups
        const { data, error } = await supabase
          .from('calls')
          .select('id, caller_name, followup_at')
          .eq('organization_id', profile.organization_id)
          .eq('is_deleted', false)
          .not('followup_at', 'is', null)
          .lte('followup_at', tomorrow.toISOString())
          .order('followup_at', { ascending: true });

        if (error) throw error;

        const overdue = (data || []).filter(f => isPast(new Date(f.followup_at)) && !isToday(new Date(f.followup_at)));
        const today = (data || []).filter(f => isToday(new Date(f.followup_at)));
        const total = overdue.length + today.length;

        if (total > 0) {
          setNotifications({
            id: 'followups',
            caller_name: today.length > 0 ? today[0].caller_name : overdue[0]?.caller_name,
            followup_at: today.length > 0 ? today[0].followup_at : overdue[0]?.followup_at,
            count: total,
          });

          // Show browser notification if permission granted and there are overdue items
          if (permission === 'granted' && overdue.length > 0) {
            new Notification('Follow-up Overdue', {
              body: `You have ${overdue.length} overdue follow-up${overdue.length > 1 ? 's' : ''}. Click to view.`,
              icon: '/images/logo-text.png',
              tag: 'followup-overdue',
              requireInteraction: false,
            });
          }
        } else {
          setNotifications(null);
        }
      } catch (error) {
        console.error('Error loading notifications:', error);
      }
    };

    loadNotifications();

    // Set up real-time subscription
    const channel = supabase
      .channel('followups-notifications')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'calls',
          filter: `organization_id=eq.${profile.organization_id}`,
        },
        () => {
          loadNotifications();
        }
      )
      .subscribe();

    // Check for follow-ups every 5 minutes
    const interval = setInterval(loadNotifications, 5 * 60 * 1000);

    return () => {
      supabase.removeChannel(channel);
      clearInterval(interval);
    };
  }, [profile?.organization_id, permission]);

  return { notifications, permission };
}

