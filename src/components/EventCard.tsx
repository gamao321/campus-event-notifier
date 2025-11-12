import { useState } from 'react';
import { Calendar, MapPin, Users, Bell, BellOff } from 'lucide-react';
import { Event, RSVP } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

type EventCardProps = {
  event: Event;
  rsvp: RSVP | null;
  rsvpCount: number;
  onRSVP: (eventId: string, status: 'going' | 'interested' | 'not_going', reminderEnabled: boolean) => Promise<void>;
};

export const EventCard = ({ event, rsvp, rsvpCount, onRSVP }: EventCardProps) => {
  const [loading, setLoading] = useState(false);
  const [reminderEnabled, setReminderEnabled] = useState(rsvp?.reminder_enabled ?? true);
  const { profile } = useAuth();

  const handleRSVP = async (status: 'going' | 'interested' | 'not_going') => {
    setLoading(true);
    try {
      await onRSVP(event.id, status, reminderEnabled);
    } finally {
      setLoading(false);
    }
  };

  const toggleReminder = async () => {
    if (rsvp) {
      setLoading(true);
      const newReminderState = !reminderEnabled;
      setReminderEnabled(newReminderState);
      try {
        await onRSVP(event.id, rsvp.status, newReminderState);
      } finally {
        setLoading(false);
      }
    }
  };

  const eventDate = new Date(event.event_date);
  const isUpcoming = eventDate > new Date();

  return (
    <div className="bg-white rounded-xl shadow-md overflow-hidden hover:shadow-lg transition-shadow">
      <div className={`h-2 ${isUpcoming ? 'bg-blue-600' : 'bg-gray-400'}`} />

      <div className="p-6">
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1">
            <h3 className="text-xl font-bold text-gray-900 mb-1">{event.title}</h3>
            <span className="inline-block px-3 py-1 bg-blue-100 text-blue-700 text-xs font-medium rounded-full">
              {event.category}
            </span>
          </div>
        </div>

        <p className="text-gray-600 mb-4 line-clamp-2">{event.description}</p>

        <div className="space-y-2 mb-4">
          <div className="flex items-center text-gray-700">
            <Calendar className="w-4 h-4 mr-2 text-blue-600" />
            <span className="text-sm">
              {eventDate.toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}
            </span>
          </div>
          <div className="flex items-center text-gray-700">
            <MapPin className="w-4 h-4 mr-2 text-blue-600" />
            <span className="text-sm">{event.location}</span>
          </div>
          <div className="flex items-center text-gray-700">
            <Users className="w-4 h-4 mr-2 text-blue-600" />
            <span className="text-sm">{rsvpCount} {rsvpCount === 1 ? 'person' : 'people'} going</span>
          </div>
        </div>

        {profile && (
          <div className="space-y-3 pt-4 border-t border-gray-200">
            <div className="flex gap-2">
              <button
                onClick={() => handleRSVP('going')}
                disabled={loading}
                className={`flex-1 py-2 px-4 rounded-lg font-medium transition-colors ${
                  rsvp?.status === 'going'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Going
              </button>
              <button
                onClick={() => handleRSVP('interested')}
                disabled={loading}
                className={`flex-1 py-2 px-4 rounded-lg font-medium transition-colors ${
                  rsvp?.status === 'interested'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Interested
              </button>
            </div>

            {rsvp && rsvp.status !== 'not_going' && (
              <button
                onClick={toggleReminder}
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 py-2 px-4 rounded-lg border border-gray-300 hover:bg-gray-50 transition-colors"
              >
                {reminderEnabled ? (
                  <>
                    <Bell className="w-4 h-4 text-blue-600" />
                    <span className="text-sm font-medium">Reminder On</span>
                  </>
                ) : (
                  <>
                    <BellOff className="w-4 h-4 text-gray-500" />
                    <span className="text-sm font-medium">Reminder Off</span>
                  </>
                )}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
