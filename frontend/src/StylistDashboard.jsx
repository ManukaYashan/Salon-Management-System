import { useEffect, useState } from 'react'

export default function StylistDashboard({ email, onLogout }) {
  const [appointments, setAppointments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  
  const [blockDate, setBlockDate] = useState('')
  const [blockTime, setBlockTime] = useState('')
  const [breakDuration, setBreakDuration] = useState(30)
  const [blockSuccess, setBlockSuccess] = useState('')
  const [timelineFilter, setTimelineFilter] = useState('all')

  const [products, setProducts] = useState([])
  const [selectedProduct, setSelectedProduct] = useState('')
  const [usageQuantity, setUsageQuantity] = useState(1)
  const [inventorySuccess, setInventorySuccess] = useState('')
  const [inventoryError, setInventoryError] = useState('')

  useEffect(() => {
    if (!email) return;

    fetch(`http://localhost:3000/api/stylist/appointments/${encodeURIComponent(email)}`, { headers: { 'Content-Type': 'application/json', 'x-salon-id': 'ea87a95a-484a-46df-a419-e12d951f58a0' } })
      .then(res => {
        if (!res.ok) throw new Error('Failed to fetch schedule')
        return res.json()
      })
      .then(data => {
        if (data.error) throw new Error(data.error)
        setAppointments(Array.isArray(data) ? data : [])
        setLoading(false)
      })
      .catch(err => {
        setError(err.message)
        setLoading(false)
      })
  }, [email])

  const fetchProducts = async () => {
    try {
      const res = await fetch('http://localhost:3000/api/products', { headers: { 'Content-Type': 'application/json', 'x-salon-id': 'ea87a95a-484a-46df-a419-e12d951f58a0' } });
      const data = await res.json();
      if (!data.error) {
        setProducts(data);
        // Only set default if one isn't currently selected, to prevent dropdown from snapping back
        if (data.length > 0) {
          setSelectedProduct(prev => prev || data[0].id);
        }
      }
    } catch (err) {
      console.error('Failed to fetch products for inventory:', err);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, [])

  const handleCompleteService = async (id) => {
    try {
      const resp = await fetch(`http://localhost:3000/api/stylist/appointments/${id}/complete`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'x-salon-id': 'ea87a95a-484a-46df-a419-e12d951f58a0' }
      });
      
      if (!resp.ok) {
        throw new Error('Failed to complete service');
      }

      // Hot-swap the UI instantly
      setAppointments(prev => prev.map(appt => 
        appt.id === id ? { ...appt, status: 'completed' } : appt
      ));
    } catch (err) {
      console.error('Completion Error:', err);
      alert('Error updating assignment. Please try again.');
    }
  };

  const handleBlockTime = async (e) => {
    e.preventDefault();
    if (!blockDate || !blockTime) return;
    try {
      const response = await fetch('http://localhost:3000/api/stylist/block-time', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-salon-id': 'ea87a95a-484a-46df-a419-e12d951f58a0' },
        body: JSON.stringify({ stylist_email: email, date: blockDate, time: blockTime, duration: breakDuration })
      });
      
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to block time');
      }

      setBlockSuccess('Time slot successfully blocked.');
      setBlockDate('');
      setBlockTime('');
      setBreakDuration(30);
      setTimeout(() => setBlockSuccess(''), 5000);

      // Refresh schedule
      const res = await fetch(`http://localhost:3000/api/stylist/appointments/${encodeURIComponent(email)}`, { headers: { 'Content-Type': 'application/json', 'x-salon-id': 'ea87a95a-484a-46df-a419-e12d951f58a0' } });
      const payload = await res.json();
      if (!payload.error) setAppointments(Array.isArray(payload) ? payload : []);
    } catch (err) {
      alert(`Error blocking time: ${err.message}`);
    }
  };

  const handleLogUsage = async (e) => {
    e.preventDefault();
    if (!selectedProduct || usageQuantity < 1) return;
    setInventoryError('');
    setInventorySuccess('');

    try {
      const response = await fetch('http://localhost:3000/api/stylist/inventory/use', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-salon-id': 'ea87a95a-484a-46df-a419-e12d951f58a0' },
        body: JSON.stringify({ stylist_email: email, product_id: selectedProduct, quantity: usageQuantity })
      });
      
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to log usage');

      setInventorySuccess(data.message || 'Usage logged successfully');
      setUsageQuantity(1);
      setTimeout(() => setInventorySuccess(''), 5000);

      // Re-fetch products to instantly update stock text via the shared function
      await fetchProducts();
    } catch (err) {
      setInventoryError(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 font-sans selection:bg-stone-200">
      {/* Heavy Top Nav */}
      <nav className="bg-[#1A1A1A] text-[#FAF9F6] px-8 py-6 flex justify-between items-center shadow-lg">
        <div className="flex items-center space-x-4">
          <div className="w-10 h-10 bg-stone-800 rounded-full flex items-center justify-center font-serif text-lg font-bold border border-stone-600 shadow-inner">
             {email?.charAt(0).toUpperCase()}
          </div>
          <div>
            <h2 className="font-serif text-xl tracking-wide">Stylist Portal</h2>
            <p className="text-[10px] uppercase tracking-widest text-stone-400 font-bold">{email}</p>
          </div>
        </div>
        <button onClick={onLogout} className="text-xs uppercase tracking-[0.2em] font-bold text-stone-400 hover:text-white transition-colors">Log Out</button>
      </nav>

      <main className="max-w-5xl mx-auto px-6 py-12">
        
        {/* Manage Availability */}
        <section className="mb-16">
          <header className="mb-6 border-b border-stone-200 pb-4">
            <h2 className="text-2xl font-serif text-stone-900">Manage Availability</h2>
          </header>
          <div className="bg-white border border-stone-200 p-8 shadow-[0_4px_12px_rgba(0,0,0,0.02)] rounded-2xl">
            {blockSuccess && <div className="mb-6 bg-emerald-50 text-emerald-800 text-xs px-4 py-3 rounded-lg border border-emerald-200 font-extrabold uppercase tracking-wider">{blockSuccess}</div>}
            <form onSubmit={handleBlockTime} className="flex flex-col md:flex-row gap-6 items-end">
              <div className="flex-1 w-full">
                <label className="block text-[10px] uppercase tracking-widest text-stone-400 font-bold mb-2">Date</label>
                <input required type="date" value={blockDate} onChange={e => setBlockDate(e.target.value)} className="w-full bg-stone-50 border border-stone-200 p-3.5 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400 transition-colors font-medium text-stone-700" />
              </div>
              <div className="flex-1 w-full">
                <label className="block text-[10px] uppercase tracking-widest text-stone-400 font-bold mb-2">Time</label>
                <input required type="time" value={blockTime} onChange={e => setBlockTime(e.target.value)} className="w-full bg-stone-50 border border-stone-200 p-3.5 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400 transition-colors font-medium text-stone-700" />
              </div>
              <div className="flex-1 w-full">
                <label className="block text-[10px] uppercase tracking-widest text-stone-400 font-bold mb-2">Duration</label>
                <select value={breakDuration} onChange={e => setBreakDuration(Number(e.target.value))} className="w-full bg-stone-50 border border-stone-200 p-3.5 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400 transition-colors font-medium text-stone-700 appearance-none">
                  <option value={30}>30 Minutes</option>
                  <option value={60}>1 Hour</option>
                  <option value={90}>1.5 Hours</option>
                  <option value={120}>2 Hours</option>
                </select>
              </div>
              <button type="submit" className="w-full md:w-auto bg-[#1A1A1A] text-white px-8 py-3.5 rounded-xl text-[11px] font-black tracking-[0.1em] uppercase hover:bg-stone-700 transition-colors shadow-sm whitespace-nowrap">
                Block Time Slot
              </button>
            </form>
          </div>
        </section>

        {/* Back Bar / Internal Usage */}
        <section className="mb-16">
          <header className="mb-6 border-b border-stone-200 pb-4">
            <h2 className="text-2xl font-serif text-stone-900">Back Bar / Internal Usage</h2>
            <p className="text-stone-500 text-sm font-medium mt-2">Log products consumed during services (e.g., bleach, color, developer) to keep inventory synchronized.</p>
          </header>
          <div className="bg-white border border-stone-200 p-8 shadow-[0_4px_12px_rgba(0,0,0,0.02)] rounded-2xl">
            {inventorySuccess && <div className="mb-6 bg-emerald-50 text-emerald-800 text-xs px-4 py-3 rounded-lg border border-emerald-200 font-extrabold uppercase tracking-wider">{inventorySuccess}</div>}
            {inventoryError && <div className="mb-6 bg-rose-50 text-rose-800 text-xs px-4 py-3 rounded-lg border border-rose-200 font-extrabold uppercase tracking-wider">{inventoryError}</div>}
            <form onSubmit={handleLogUsage} className="flex flex-col md:flex-row gap-6 items-end">
              <div className="flex-1 w-full">
                <label className="block text-[10px] uppercase tracking-widest text-stone-400 font-bold mb-2">Product</label>
                <select value={selectedProduct} onChange={e => setSelectedProduct(e.target.value)} className="w-full bg-stone-50 border border-stone-200 p-3.5 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400 transition-colors font-medium text-stone-700 appearance-none">
                  {products.map(p => (
                    <option key={p.id} value={p.id} disabled={p.stock_quantity <= 0}>
                      {p.name} - {p.stock_quantity > 0 ? `${p.stock_quantity} in stock` : 'Out of Stock'}
                    </option>
                  ))}
                </select>
              </div>
              <div className="w-full md:w-32">
                <label className="block text-[10px] uppercase tracking-widest text-stone-400 font-bold mb-2">Quantity</label>
                <input required type="number" min="1" value={usageQuantity} onChange={e => setUsageQuantity(Number(e.target.value))} className="w-full bg-stone-50 border border-stone-200 p-3.5 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400 transition-colors font-medium text-stone-700 text-center" />
              </div>
              <button type="submit" disabled={!selectedProduct || products.find(p => p.id === selectedProduct)?.stock_quantity < usageQuantity} className="w-full md:w-auto bg-[#1A1A1A] text-white px-8 py-3.5 rounded-xl text-[11px] font-black tracking-[0.1em] uppercase hover:bg-stone-700 transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap">
                Log Usage
              </button>
            </form>
          </div>
        </section>

        <header className="mb-12 border-b border-stone-200 pb-6 flex flex-col md:flex-row justify-between items-start md:items-end">
          <div>
            <h1 className="text-4xl font-serif text-stone-900 mb-2">My Daily Schedule</h1>
            <p className="text-stone-500 text-sm font-medium">Review incoming clients and manage your workflow.</p>
          </div>
          <div className="mt-4 md:mt-0 text-[10px] uppercase tracking-widest text-stone-500 font-bold bg-white px-4 py-3 border border-stone-200 rounded-lg shadow-[0_4px_12px_rgba(0,0,0,0.03)] selection:bg-transparent">
            Assignments Today: <span className="text-stone-800 ml-1">{appointments.filter(a => a.appointment_date === new Date().toISOString().split('T')[0]).length}</span>
          </div>
        </header>

        {/* Timeline Filter Pills */}
        <div className="flex items-center space-x-3 mb-8 overflow-x-auto">
          {['all', 'today', 'upcoming', 'past'].map(filter => (
            <button
              key={filter}
              onClick={() => setTimelineFilter(filter)}
              className={`px-4 py-2 rounded-full text-[10px] font-bold uppercase tracking-widest transition-colors whitespace-nowrap ${
                timelineFilter === filter
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-stone-600 border border-stone-200 hover:border-stone-400'
              }`}
            >
              {filter === 'past' ? 'Past / Completed' : filter}
            </button>
          ))}
        </div>

        {loading && (
          <div className="flex justify-center items-center py-20">
            <div className="w-8 h-8 border-b-2 border-stone-900 rounded-full animate-spin"></div>
          </div>
        )}

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-800 p-6 shadow-sm rounded-lg flex items-center space-x-4">
             <svg className="w-6 h-6 text-rose-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
            <div>
              <h4 className="font-bold mb-0.5">Schedule Sync Error</h4>
              <p className="text-sm">{error}</p>
            </div>
          </div>
        )}

        {!loading && !error && (() => {
          const todayStr = new Date().toISOString().split('T')[0];
          const filtered = [...appointments].sort((a, b) => {
            const dateA = new Date(`${a.appointment_date}T${a.appointment_time}`);
            const dateB = new Date(`${b.appointment_date}T${b.appointment_time}`);
            return dateA - dateB;
          }).filter(appt => {
            if (timelineFilter === 'today') return appt.appointment_date === todayStr;
            if (timelineFilter === 'upcoming') return appt.appointment_date > todayStr;
            if (timelineFilter === 'past') return appt.appointment_date < todayStr || appt.status === 'completed';
            return true;
          });

          if (filtered.length === 0) return (
            <div className="text-center py-24 bg-white border border-stone-200 shadow-[0_4px_24px_rgba(0,0,0,0.02)] rounded-3xl">
              <svg className="w-16 h-16 mx-auto text-stone-300 mb-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
              <p className="font-serif italic text-3xl text-stone-500">No appointments match this filter.</p>
            </div>
          );

          return (
          <div className="grid grid-cols-1 gap-6">
            {filtered.map(appt => (
              <div key={appt.id} className={`border border-stone-200 p-8 shadow-[0_4px_12px_rgba(0,0,0,0.02)] flex flex-col md:flex-row items-center justify-between transition-shadow duration-300 group rounded-2xl ${appt.status === 'blocked' ? 'bg-stone-100 opacity-80' : 'bg-white hover:shadow-[0_8px_24px_rgba(0,0,0,0.06)]'}`}>
                
                {/* Time Strip */}
                <div className="flex flex-col md:items-start text-center md:text-left md:w-48 border-b md:border-b-0 md:border-r border-stone-200 pb-6 md:pb-0 md:pr-8 md:mr-8 w-full">
                  <span className="text-stone-400 text-[10px] uppercase tracking-[0.2em] font-bold mb-2">Time</span>
                  <span className="font-serif text-3xl text-stone-900 group-hover:text-stone-600 transition-colors">{appt.appointment_time}</span>
                  <span className="text-xs font-semibold text-stone-500 mt-2">{new Date(appt.appointment_date).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric'})}</span>
                </div>

                {/* Info Block */}
                <div className="flex-1 w-full py-6 md:py-0 text-center md:text-left flex flex-col justify-center">
                  {appt.status === 'blocked' ? (
                    <>
                      <span className="text-stone-400 text-[10px] uppercase tracking-[0.2em] font-bold mb-2">Schedule Locked</span>
                      <h3 className="font-serif text-2xl text-stone-500 mb-1 italic">Unavailable / Break</h3>
                    </>
                  ) : (
                    <>
                      <span className="text-stone-400 text-[10px] uppercase tracking-[0.2em] font-bold mb-2">Client Profile</span>
                      <h3 className="font-serif text-2xl text-stone-900 mb-1">{appt.customer_name}</h3>
                      <div className="inline-flex items-center space-x-2 mt-2 bg-stone-50 border border-stone-200 px-3 py-1.5 rounded-md self-center md:self-start">
                         <span className="text-xs font-black text-stone-700">{appt.services?.name || 'Assigned Service'}</span>
                         <span className="text-stone-400">&bull;</span>
                         <span className="text-[10px] uppercase tracking-widest font-bold text-stone-500">{appt.services?.duration_minutes || '60'} min block</span>
                      </div>
                    </>
                  )}
                </div>

                {/* Actions */}
                <div className="w-full md:w-auto pt-6 md:pt-0">
                  {appt.status === 'blocked' ? (
                    <div className="bg-stone-200 border border-stone-300 text-stone-500 px-8 py-5 text-center rounded-xl flex items-center justify-center shadow-inner w-full">
                       <span className="text-[10px] tracking-widest uppercase font-bold text-stone-600">Personal Time</span>
                    </div>
                  ) : appt.status === 'completed' ? (
                    <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-8 py-5 text-center rounded-xl flex items-center justify-center space-x-2 shadow-sm transition-all duration-300 w-full">
                       <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7"></path></svg>
                       <span className="text-xs tracking-[0.2em] uppercase font-bold">Done</span>
                    </div>
                  ) : appt.status === 'approved' ? (
                    <button onClick={() => handleCompleteService(appt.id)} className="border border-stone-900 bg-stone-900 text-stone-50 px-8 py-5 text-xs tracking-[0.2em] uppercase font-bold hover:bg-stone-800 hover:text-white transition-all w-full shadow-lg hover:shadow-none rounded-xl">
                      Complete Service
                    </button>
                  ) : (
                    <div className="bg-stone-100 border border-stone-200 text-stone-400 px-6 py-5 text-center rounded-xl flex items-center justify-center shadow-inner w-full">
                      <span className="text-[10px] tracking-widest uppercase font-bold px-4">Waiting on Admin</span>
                    </div>
                  )}
                </div>
                
              </div>
            ))}
          </div>
          );
        })()}
      </main>
    </div>
  )
}
