import { useState, useEffect } from 'react';
import { supabase, Event, RSVP } from '../lib/supabase';
import { EventCard } from './EventCard';
import { useAuth } from '../contexts/AuthContext';
import { Calendar } from 'lucide-react';

export const EventList = () => {
  const [events, setEvents] = useState<Event[]>([]);
  const [rsvps, setRsvps] = useState<RSVP[]>([]);
  const [rsvpCounts, setRsvpCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'upcoming' | 'past'>('upcoming');
  const { user } = useAuth();

  const fetchEvents = async () => {
    const { data, error } = await supabase
      .from('events')
      .select('*')
      .order('event_date', { ascending: true });

    if (error) {
      console.error('Error fetching events:', error);
      return;
    }

    setEvents(data || []);
  };

  const fetchRsvps = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('rsvps')
      .select('*')
      .eq('user_id', user.id);

    if (error) {
      console.error('Error fetching RSVPs:', error);
      return;
    }

    setRsvps(data || []);
  };

  const fetchRsvpCounts = async () => {
    const { data, error } = await supabase
      .from('rsvps')
      .select('event_id')
      .eq('status', 'going');

    if (error) {
      console.error('Error fetching RSVP counts:', error);
      return;
    }

    const counts: Record<string, number> = {};
    data.forEach((rsvp) => {
      counts[rsvp.event_id] = (counts[rsvp.event_id] || 0) + 1;
    });

    setRsvpCounts(counts);
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([fetchEvents(), fetchRsvps(), fetchRsvpCounts()]);
      setLoading(false);
    };

    loadData();
  }, [user]);

  const handleRSVP = async (eventId: string, status: 'going' | 'interested' | 'not_going', reminderEnabled: boolean) => {
    if (!user) return;

    const existingRsvp = rsvps.find((r) => r.event_id === eventId);

    if (existingRsvp) {
      const { error } = await supabase
        .from('rsvps')
        .update({ status, reminder_enabled: reminderEnabled })
        .eq('id', existingRsvp.id);

      if (error) {
        console.error('Error updating RSVP:', error);
        return;
      }
    } else {
      const { error } = await supabase
        .from('rsvps')
        .insert({
          event_id: eventId,
          user_id: user.id,
          status,
          reminder_enabled: reminderEnabled,
        });

      if (error) {
        console.error('Error creating RSVP:', error);
        return;
      }
    }

    await Promise.all([fetchRsvps(), fetchRsvpCounts()]);
  };

  const filteredEvents = events.filter((event) => {
    const eventDate = new Date(event.event_date);
    const now = new Date();

    if (filter === 'upcoming') {
      return eventDate > now;
    } else if (filter === 'past') {
      return eventDate <= now;
    }
    return true;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex gap-2 mb-6">
        <button
          onClick={() => setFilter('all')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            filter === 'all'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          All Events
        </button>
        <button
          onClick={() => setFilter('upcoming')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            filter === 'upcoming'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          Upcoming
        </button>
        <button
          onClick={() => setFilter('past')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            filter === 'past'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          Past Events
        </button>
      </div>

      {filteredEvents.length === 0 ? (
        <div className="text-center py-12">
          <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-700 mb-2">No events found</h3>
          <p className="text-gray-500">Check back later for upcoming events!</p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredEvents.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              rsvp={rsvps.find((r) => r.event_id === event.id) || null}
              rsvpCount={rsvpCounts[event.id] || 0}
              onRSVP={handleRSVP}
            />
          ))}
        </div>
      )}
    </div>
  );
};
