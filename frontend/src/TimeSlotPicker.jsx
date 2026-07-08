import React, { useState, useEffect } from 'react';

export default function TimeSlotPicker({ selectedDate, stylistEmail, serviceDuration, onTimeSelect }) {
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);

  useEffect(() => {
    // Reset selection implicitly when inputs pivot
    setSelectedSlot(null);

    // Guard against empty configurations
    if (!selectedDate || !stylistEmail || !serviceDuration) {
      setSlots([]);
      return;
    }

    const fetchAvailability = async () => {
      setLoading(true);
      setError(null);
      
      try {
        const response = await fetch(`http://localhost:3000/api/availability?date=${selectedDate}&stylist_id=${encodeURIComponent(stylistEmail)}&duration=${serviceDuration}`, { headers: { 'Content-Type': 'application/json', 'x-salon-id': 'ea87a95a-484a-46df-a419-e12d951f58a0' } });
        
        if (!response.ok) {
          throw new Error('Failed to fetch availability mask.');
        }

        const data = await response.json();
        setSlots(data);
      } catch (err) {
        console.error('Time slot error:', err);
        setError('Error loading schedule.');
      } finally {
        setLoading(false);
      }
    };

    fetchAvailability();
  }, [selectedDate, stylistEmail, serviceDuration]);

  const handleSlotSelection = (time) => {
    setSelectedSlot(time);
    if (onTimeSelect) {
      onTimeSelect(time);
    }
  };

  if (!selectedDate || !stylistEmail || !serviceDuration) {
    return null; // Don't render until all active targets exist
  }

  if (loading) {
    return (
      <div className="w-full py-8 flex flex-col items-center justify-center">
        <div className="w-5 h-5 border-2 border-slate-200 border-t-slate-900 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full text-center py-4 text-xs text-rose-600">
        {error}
      </div>
    );
  }

  if (slots.length === 0) {
    return (
      <div className="w-full py-8 text-center text-slate-500 text-sm font-medium">
        No slots available for this day.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {slots.map((time) => {
        const isSelected = selectedSlot === time;
        return (
          <button
            key={time}
            onClick={(e) => {
                e.preventDefault(); 
                handleSlotSelection(time);
            }}
            type="button"
            className={`
              py-3 px-4 rounded-md text-sm font-semibold tracking-wide border transition-colors duration-200
              ${isSelected 
                ? 'bg-slate-900 border-slate-900 text-white' 
                : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400'}
            `}
          >
            {time}
          </button>
        );
      })}
    </div>
  );
}
