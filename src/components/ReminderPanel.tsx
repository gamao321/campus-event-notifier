import { useState, useEffect } from 'react';
import { supabase, Event, RSVP } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Bell, Calendar, MapPin, Clock } from 'lucide-react';

export const ReminderPanel = () => {
  const [upcomingEvents, setUpcomingEvents] = useState<(Event & { rsvp: RSVP })[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    const fetchUpcomingEvents = async () => {
      if (!user) return;

      const now = new Date().toISOString();
      const threeDaysFromNow = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString();

      const { data: rsvpData, error: rsvpError } = await supabase
        .from('rsvps')
        .select('*')
        .eq('user_id', user.id)
        .eq('reminder_enabled', true)
        .in('status', ['going', 'interested']);

      if (rsvpError) {
        console.error('Error fetching RSVPs:', rsvpError);
        setLoading(false);
        return;
      }

      const eventIds = rsvpData.map((rsvp) => rsvp.event_id);

      if (eventIds.length === 0) {
        setUpcomingEvents([]);
        setLoading(false);
        return;
      }

      const { data: eventData, error: eventError } = await supabase
        .from('events')
        .select('*')
        .in('id', eventIds)
        .gte('event_date', now)
        .lte('event_date', threeDaysFromNow)
        .order('event_date', { ascending: true });

      if (eventError) {
        console.error('Error fetching events:', eventError);
        setLoading(false);
        return;
      }

      const eventsWithRsvps = eventData.map((event) => ({
        ...event,
        rsvp: rsvpData.find((rsvp) => rsvp.event_id === event.id)!,
      }));

      setUpcomingEvents(eventsWithRsvps);
      setLoading(false);
    };

    fetchUpcomingEvents();
  }, [user]);

  const getTimeUntilEvent = (eventDate: string) => {
    const now = new Date();
    const event = new Date(eventDate);
    const diffInHours = Math.floor((event.getTime() - now.getTime()) / (1000 * 60 * 60));
    const diffInDays = Math.floor(diffInHours / 24);

    if (diffInDays > 0) {
      return `in ${diffInDays} ${diffInDays === 1 ? 'day' : 'days'}`;
    } else if (diffInHours > 0) {
      return `in ${diffInHours} ${diffInHours === 1 ? 'hour' : 'hours'}`;
    } else {
      return 'soon';
    }
  };

  if (loading) {
    return (
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
        <div className="animate-pulse flex gap-3">
          <div className="w-10 h-10 bg-blue-200 rounded-full"></div>
          <div className="flex-1 space-y-2">
            <div className="h-4 bg-blue-200 rounded w-3/4"></div>
            <div className="h-3 bg-blue-200 rounded w-1/2"></div>
          </div>
        </div>
      </div>
    );
  }

  if (upcomingEvents.length === 0) {
    return null;
  }

  return (
    <div className="bg-blue-50 border border-blue-200 rounded-xl p-6 mb-6">
      <div className="flex items-center gap-2 mb-4">
        <Bell className="w-5 h-5 text-blue-600" />
        <h3 className="text-lg font-bold text-gray-900">Upcoming Reminders</h3>
      </div>

      <div className="space-y-3">
        {upcomingEvents.map((event) => (
          <div
            key={event.id}
            className="bg-white rounded-lg p-4 shadow-sm border border-blue-100"
          >
            <div className="flex items-start justify-between mb-2">
              <h4 className="font-semibold text-gray-900">{event.title}</h4>
              <span className="text-xs font-medium px-2 py-1 bg-blue-100 text-blue-700 rounded">
                {getTimeUntilEvent(event.event_date)}
              </span>
            </div>

            <div className="space-y-1 text-sm text-gray-600">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                <span>
                  {new Date(event.event_date).toLocaleDateString('en-US', {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                  })}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4" />
                <span>
                  {new Date(event.event_date).toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                <span>{event.location}</span>
              </div>
            </div>

            <div className="mt-2 pt-2 border-t border-gray-200">
              <span className="text-xs text-gray-500">
                Status: <span className="font-medium capitalize">{event.rsvp.status}</span>
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
