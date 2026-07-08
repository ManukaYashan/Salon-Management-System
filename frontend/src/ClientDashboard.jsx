import { useEffect, useState } from 'react'

export default function ClientDashboard({ email, onLogout }) {
  const [appointments, setAppointments] = useState([])
  const [eventRequests, setEventRequests] = useState([])
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [clientFilter, setClientFilter] = useState('upcoming')

  useEffect(() => {
    if (!email) return

    Promise.all([
      fetch(`http://localhost:3000/api/client/appointments/${encodeURIComponent(email)}`, { headers: { 'Content-Type': 'application/json', 'x-salon-id': 'ea87a95a-484a-46df-a419-e12d951f58a0' } }).then(res => res.json()),
      fetch(`http://localhost:3000/api/client/orders/${encodeURIComponent(email)}`, { headers: { 'Content-Type': 'application/json', 'x-salon-id': 'ea87a95a-484a-46df-a419-e12d951f58a0' } }).then(res => res.json()),
      fetch(`http://localhost:3000/api/client/events/${encodeURIComponent(email)}`, { headers: { 'Content-Type': 'application/json', 'x-salon-id': 'ea87a95a-484a-46df-a419-e12d951f58a0' } }).then(res => res.json())
    ])
    .then(([apptsData, ordersData, eventsData]) => {
      setAppointments(Array.isArray(apptsData) ? apptsData : [])
      setOrders(Array.isArray(ordersData) ? ordersData : [])
      setEventRequests(Array.isArray(eventsData) ? eventsData : [])
      setLoading(false)
    })
    .catch(err => {
      console.error('Portal Sync Error:', err)
      setLoading(false)
    })
  }, [email])

  const handleCancelAppointment = async (id) => {
    try {
      const res = await fetch(`http://localhost:3000/api/client/appointments/${id}/cancel`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'x-salon-id': 'ea87a95a-484a-46df-a419-e12d951f58a0' }
      });
      if (!res.ok) {
        const errorData = await res.json()
        throw new Error(errorData.error || 'Failed to cancel appointment')
      }
      
      setAppointments(prev => prev.map(appt => 
        appt.id === id ? { ...appt, status: 'cancelled' } : appt
      ))
    } catch (err) {
      alert(err.message)
    }
  }

  return (
    <div className="font-sans">
      <main className="max-w-[1400px] mx-auto px-6 py-16 grid grid-cols-1 lg:grid-cols-3 gap-12">
        
        {/* Appointments Section */}
        <section>
          <header className="mb-8 border-b border-[#EAE6E1] pb-4">
            <h2 className="text-3xl font-serif text-[#1A1A1A]">Booking History</h2>
          </header>

          {/* Client Filter Pills */}
          <div className="flex items-center space-x-3 mb-6 overflow-x-auto">
            {['upcoming', 'completed', 'cancelled'].map(filter => (
              <button
                key={filter}
                onClick={() => setClientFilter(filter)}
                className={`px-4 py-2 rounded-full text-[10px] font-bold uppercase tracking-widest transition-colors whitespace-nowrap ${
                  clientFilter === filter
                    ? 'bg-slate-900 text-white'
                    : 'bg-white text-[#8C857B] border border-[#EAE6E1] hover:border-[#8C857B]'
                }`}
              >
                {filter}
              </button>
            ))}
          </div>

          {loading ? (
             <div className="text-[#8C857B] font-serif italic text-lg">Syncing records...</div>
          ) : (() => {
            const filtered = [...appointments].sort((a, b) => {
              const dateA = new Date(`${a.appointment_date}T${a.appointment_time}`);
              const dateB = new Date(`${b.appointment_date}T${b.appointment_time}`);
              return dateA - dateB;
            }).filter(appt => {
              if (clientFilter === 'upcoming') return appt.status === 'pending' || appt.status === 'approved';
              if (clientFilter === 'completed') return appt.status === 'completed';
              if (clientFilter === 'cancelled') return appt.status === 'cancelled';
              return true;
            });

            if (filtered.length === 0) return (
              <div className="bg-white border border-[#EAE6E1] p-12 text-center text-[#8C857B] font-serif italic shadow-sm text-xl">No {clientFilter} reservations found.</div>
            );

            return (
            <div className="space-y-6">
              {filtered.map(appt => (
                <div key={appt.id} className="bg-white border border-[#EAE6E1] p-6 shadow-sm group hover:border-[#8C857B] transition-colors">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h4 className="font-serif text-xl text-[#1A1A1A]">{appt.services?.name || 'Assigned Service'}</h4>
                      <p className="text-[#8C857B] text-[11px] uppercase tracking-widest font-bold mt-1">
                        {new Date(appt.appointment_date).toLocaleDateString()} at {appt.appointment_time}
                      </p>
                    </div>
                    <div>
                      {appt.status === 'cancelled' && <span className="text-[10px] font-black uppercase tracking-widest bg-rose-50 text-rose-700 border border-rose-200 px-3 py-1 rounded-full shadow-sm">Cancelled</span>}
                      {appt.status === 'completed' && <span className="text-[10px] font-black uppercase tracking-widest bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1 rounded-full shadow-sm">Completed</span>}
                    </div>
                  </div>

                  {(appt.status === 'pending' || appt.status === 'approved') && (
                    <div className="mt-6 pt-6 border-t border-[#EAE6E1] flex justify-between items-center">
                      <span className="text-[10px] uppercase tracking-widest text-[#8C857B] font-bold">Status: {appt.status}</span>
                      <button 
                        onClick={() => handleCancelAppointment(appt.id)}
                        className="text-[10px] uppercase tracking-widest font-bold text-rose-600 hover:text-white border border-rose-600 hover:bg-rose-600 px-6 py-2.5 transition-colors shadow-sm"
                      >
                        Cancel Reservation
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
            );
          })()}
        </section>

        {/* VIP Event History */}
        <section>
          <header className="mb-8 border-b border-[#EAE6E1] pb-4">
            <h2 className="text-3xl font-serif text-[#1A1A1A]">Special Events</h2>
          </header>

          {loading ? (
             <div className="text-[#8C857B] font-serif italic text-lg">Syncing events...</div>
          ) : eventRequests.length === 0 ? (
             <div className="bg-white border border-[#EAE6E1] p-12 text-center text-[#8C857B] font-serif italic shadow-sm text-xl">No VIP inquiries found.</div>
          ) : (
            <div className="space-y-6">
              {eventRequests.map(event => (
                <div key={event.id} className="bg-[#FAF9F6] border border-[#EAE6E1] p-8 shadow-sm group hover:border-[#8C857B] transition-colors relative overflow-hidden">
                   <div className="flex justify-between items-start mb-6">
                     <div>
                       <h4 className="font-serif text-2xl text-[#1A1A1A] mb-2 leading-tight">{event.location}</h4>
                       <span className="text-[#8C857B] text-[10px] uppercase font-bold tracking-widest">{new Date(event.event_date).toLocaleDateString()} &bull; {event.party_size} Guests</span>
                     </div>
                   </div>

                   <div className="border-t border-[#EAE6E1] pt-6 flex justify-between items-center mt-auto">
                     {event.status === 'quoted' || event.quoted_price ? (
                        <div className="w-full text-center py-4 bg-emerald-50 border border-emerald-200 shadow-inner">
                           <span className="block text-[10px] uppercase font-black tracking-widest text-emerald-800 mb-2">Official Quote Sent</span>
                           <span className="text-4xl font-serif text-emerald-700 tracking-tight">${event.quoted_price}</span>
                        </div>
                     ) : (
                        <div className="w-full text-center py-6 px-4 border border-dashed border-[#D4CFCD] bg-white">
                           <span className="text-[11px] font-bold uppercase tracking-widest text-[#8C857B]">Awaiting Custom Quote</span>
                        </div>
                     )}
                   </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Retail Order History */}
        <section>
          <header className="mb-8 border-b border-[#EAE6E1] pb-4">
            <h2 className="text-3xl font-serif text-[#1A1A1A]">Retail Receipts</h2>
          </header>

          {loading ? (
             <div className="text-[#8C857B] font-serif italic text-lg">Syncing receipts...</div>
          ) : orders.length === 0 ? (
             <div className="bg-white border border-[#EAE6E1] p-12 text-center text-[#8C857B] font-serif italic shadow-sm text-xl">No orders placed yet.</div>
          ) : (
            <div className="space-y-6">
              {orders.map(order => (
                <div key={order.id} className="bg-[#1A1A1A] text-[#FAF9F6] p-8 shadow-xl relative overflow-hidden group">
                   <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-[0.08] transition-opacity">
                      <svg className="w-32 h-32" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"></path></svg>
                   </div>
                   
                   <div className="relative z-10">
                     <div className="flex justify-between items-baseline mb-6 border-b border-stone-800 pb-4">
                       <span className="font-serif text-3xl text-stone-300">${order.total_amount}</span>
                       <span className="text-[10px] uppercase tracking-widest font-black text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded shadow-sm border border-emerald-500/20">
                         {order.status}
                       </span>
                     </div>
                     
                     <div className="space-y-4 mb-8">
                       {order.order_items?.map((item, i) => (
                         <div key={i} className="flex justify-between text-sm items-center">
                           <span className="text-stone-400 font-light text-[15px]"><span className="text-stone-500 font-bold mr-2">{item.quantity}x</span> {item.products?.name}</span>
                           <span className="text-stone-300 font-serif border-b border-stone-800 border-dashed pb-0.5">${item.price_at_purchase}</span>
                         </div>
                       ))}
                     </div>
                     
                     <div className="text-[10px] text-stone-500 font-bold uppercase tracking-widest text-right">
                       Processed: <span className="text-stone-400 ml-1">{new Date(order.created_at).toLocaleDateString()}</span>
                     </div>
                   </div>
                </div>
              ))}
            </div>
          )}
        </section>

      </main>
    </div>
  )
}
