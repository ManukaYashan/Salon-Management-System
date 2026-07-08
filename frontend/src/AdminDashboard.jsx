import { useEffect, useState } from 'react';

export default function AdminDashboard({ onLogout }) {
  const [appointments, setAppointments] = useState([]);
  const [eventRequests, setEventRequests] = useState([]);
  const [quoteInputs, setQuoteInputs] = useState({});
  const [analytics, setAnalytics] = useState(null);
  
  const [newStylist, setNewStylist] = useState({ name: '', email: '' });
  const [newProduct, setNewProduct] = useState({ name: '', price: '', description: '', image_url: '', stock_quantity: '' });
  const [stylistSuccess, setStylistSuccess] = useState('');
  const [productSuccess, setProductSuccess] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [adminFilter, setAdminFilter] = useState('all');
  const [activeView, setActiveView] = useState('Overview');

  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [services, setServices] = useState([]);

  const fetchOrders = async () => {
    try {
      const res = await fetch('http://localhost:3000/api/admin/orders', { headers: { 'Content-Type': 'application/json', 'x-salon-id': 'ea87a95a-484a-46df-a419-e12d951f58a0' } });
      const data = await res.json();
      if (!data.error) setOrders(data);
    } catch (err) {
      console.error('Failed to fetch admin orders:', err);
    }
  };

  const fetchProducts = async () => {
    try {
      const res = await fetch('http://localhost:3000/api/products', { headers: { 'Content-Type': 'application/json', 'x-salon-id': 'ea87a95a-484a-46df-a419-e12d951f58a0' } });
      const data = await res.json();
      if (!data.error) setProducts(data);
    } catch (err) {
      console.error('Failed to fetch admin products:', err);
    }
  };

  const fetchServices = async () => {
    try {
      const res = await fetch('http://localhost:3000/api/services', { headers: { 'Content-Type': 'application/json', 'x-salon-id': 'ea87a95a-484a-46df-a419-e12d951f58a0' } });
      const data = await res.json();
      if (!data.error) setServices(data);
    } catch (err) {
      console.error('Failed to fetch admin services:', err);
    }
  };

  const handleRestock = async (id, name) => {
    const rawVal = window.prompt(`How many items of ${name} were received?`);
    if (rawVal === null || rawVal.trim() === '') return;
    const added_quantity = Number(rawVal);
    
    if (isNaN(added_quantity) || added_quantity <= 0) {
      return alert('Must enter a valid positive number for restock.');
    }

    try {
      const response = await fetch(`http://localhost:3000/api/admin/products/${id}/restock`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'x-salon-id': 'ea87a95a-484a-46df-a419-e12d951f58a0' },
        body: JSON.stringify({ added_quantity })
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to restock.');
      }
      await fetchProducts();
    } catch(err) {
      alert(`Restock Error: ${err.message}`);
    }
  };

  const handleFulfillOrder = async (orderId) => {
    try {
      const resp = await fetch(`http://localhost:3000/api/admin/orders/${orderId}/fulfill`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'x-salon-id': 'ea87a95a-484a-46df-a419-e12d951f58a0' }
      });
      if (!resp.ok) {
        const errorData = await resp.json();
        throw new Error(errorData.error || 'Failed to fulfill order');
      }
      await fetchOrders();
    } catch (err) {
      alert(`Fulfillment Error: ${err.message}`);
    }
  };

  useEffect(() => {
    fetchProducts();
    fetchOrders();
    fetchServices();
    Promise.all([
      fetch('http://localhost:3000/api/admin/appointments', { headers: { 'Content-Type': 'application/json', 'x-salon-id': 'ea87a95a-484a-46df-a419-e12d951f58a0' } }).then(res => res.json()),
      fetch('http://localhost:3000/api/admin/events', { headers: { 'Content-Type': 'application/json', 'x-salon-id': 'ea87a95a-484a-46df-a419-e12d951f58a0' } }).then(res => res.json()),
      fetch('http://localhost:3000/api/admin/analytics', { headers: { 'Content-Type': 'application/json', 'x-salon-id': 'ea87a95a-484a-46df-a419-e12d951f58a0' } }).then(res => res.json())
    ])
    .then(([apptsData, eventsData, analyticsData]) => {
      if (apptsData.error) throw new Error(apptsData.error);
      if (eventsData.error) throw new Error(eventsData.error);
      if (analyticsData.error) throw new Error(analyticsData.error);
      setAppointments(Array.isArray(apptsData) ? apptsData : []);
      setEventRequests(Array.isArray(eventsData) ? eventsData : []);
      setAnalytics(analyticsData);
      setLoading(false);
    })
    .catch(err => {
      setError(err.message);
      setLoading(false);
    });
  }, []);

  const handleSendQuote = async (id) => {
    const amount = Number(quoteInputs[id]);
    if (!amount || amount <= 0) return alert('Enter a valid quote amount.');

    try {
      const response = await fetch(`http://localhost:3000/api/admin/events/${id}/quote`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'x-salon-id': 'ea87a95a-484a-46df-a419-e12d951f58a0' },
        body: JSON.stringify({ quoted_price: amount })
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to send quote.');
      }

      setEventRequests(prev => prev.map(event => 
        event.id === id ? { ...event, status: 'quoted', quoted_price: amount } : event
      ));
    } catch (err) {
      alert(`Quote Error: ${err.message}`);
    }
  };

  const handleStylistSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch('http://localhost:3000/api/admin/stylists', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-salon-id': 'ea87a95a-484a-46df-a419-e12d951f58a0' },
        body: JSON.stringify(newStylist)
      });
      if (!response.ok) throw new Error('Failed to add stylist');
      setStylistSuccess(`Stylist ${newStylist.name} successfully added.`);
      setNewStylist({ name: '', email: '' });
      setTimeout(() => setStylistSuccess(''), 5000);
    } catch (err) {
      alert(`Error: ${err.message}`);
    }
  };

  const handleProductSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch('http://localhost:3000/api/admin/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-salon-id': 'ea87a95a-484a-46df-a419-e12d951f58a0' },
        body: JSON.stringify({ ...newProduct, price: Number(newProduct.price), stock_quantity: Number(newProduct.stock_quantity) })
      });
      if (!response.ok) throw new Error('Failed to add product');
      setProductSuccess(`Product ${newProduct.name} successfully added.`);
      setNewProduct({ name: '', price: '', description: '', image_url: '', stock_quantity: '' });
      setTimeout(() => setProductSuccess(''), 5000);
      fetchProducts();
    } catch (err) {
      alert(`Error: ${err.message}`);
    }
  };

  const handleStatusChange = async (id, newStatus) => {
    try {
      const response = await fetch(`http://localhost:3000/api/admin/appointments/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'x-salon-id': 'ea87a95a-484a-46df-a419-e12d951f58a0' },
        body: JSON.stringify({ status: newStatus })
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to update status');
      }

      setAppointments(prev => prev.map(appt => 
        appt.id === id ? { ...appt, status: newStatus } : appt
      ));
    } catch (err) {
      alert(`Status Update Error: ${err.message}`);
    }
  };

  // Derive unique clients list for Client Base View
  const getClientBase = () => {
    const clientsMap = {};
    appointments.forEach(appt => {
      const email = appt.customer_email || 'no-email@bespoke.com';
      const name = appt.customer_name || 'Anonymous';
      if (!clientsMap[email]) {
        clientsMap[email] = {
          name,
          email,
          bookingsCount: 0,
          totalSpent: 0,
          lastAppointment: null
        };
      }
      clientsMap[email].bookingsCount += 1;
      if (appt.status === 'completed' || appt.status === 'approved') {
        clientsMap[email].totalSpent += (appt.services?.price || 0);
      }
      if (appt.appointment_date) {
        const timeStr = appt.appointment_time || '00:00';
        const dateStr = `${appt.appointment_date}T${timeStr}`;
        const apptDate = new Date(dateStr);
        if (!isNaN(apptDate.getTime())) {
          if (!clientsMap[email].lastAppointment || apptDate > new Date(clientsMap[email].lastAppointment)) {
            clientsMap[email].lastAppointment = dateStr;
          }
        }
      }
    });
    return Object.values(clientsMap);
  };

  // Generate dynamic view descriptive subtitle
  const getViewSubtitle = () => {
    switch (activeView) {
      case 'Overview':
        return "Summary of business performance, staff management, and VIP event inquiries.";
      case 'Appointments':
        return "Review, approve, or cancel incoming client bookings.";
      case 'Retail Orders':
        return "Fulfill physical product shipments and track retail revenue.";
      case 'Warehouse':
        return "Manage product stock levels, restock items, and add inventory.";
      case 'Services Menu':
        return "List and inspect available client salon services.";
      case 'Client Base':
        return "Track client statistics, total bookings, and estimated spending.";
      default:
        return "Bespoke Salon Management Portal.";
    }
  };

  const clients = getClientBase();
  const revenueToday = appointments.reduce((sum, a) => sum + (a.services?.price || 0), 0);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans flex flex-col md:flex-row antialiased selection:bg-indigo-100 selection:text-indigo-900">
      
      {/* Sidebar Navigation */}
      <aside className="w-full md:w-64 bg-[#0f172a] text-slate-300 flex flex-col shadow-xl z-20 flex-shrink-0">
        <div className="p-5 border-b border-slate-800/60">
          <div className="flex items-center space-x-3 mb-1">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-black text-lg shadow-md shadow-indigo-600/30">B</div>
            <h2 className="text-xl font-extrabold tracking-tight text-white">Bespoke</h2>
          </div>
          <p className="text-slate-500 text-[9px] font-bold uppercase tracking-[0.2em] ml-11">Salon Portal</p>
        </div>
        
        <nav className="flex-1 p-4 space-y-1.5">
          {[
            { id: 'Overview', label: 'Overview', path: 'M4 6a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2H6a2 2 0 01-2-2v-4zM14 16a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2h-2a2 2 0 01-2-2v-4z' },
            { id: 'Appointments', label: 'Appointments', path: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z' },
            { id: 'Retail Orders', label: 'Retail Orders', path: 'M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z' },
            { id: 'Warehouse', label: 'Warehouse', path: 'M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4' },
            { id: 'Services Menu', label: 'Services Menu', path: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2' },
            { id: 'Client Base', label: 'Client Base', path: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z' }
          ].map(item => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveView(item.id)}
                className={`w-full flex items-center space-x-3 px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all duration-200 text-left ${
                  isActive 
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
                }`}
              >
                <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d={item.path}></path>
                </svg>
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-slate-800/60 mt-auto bg-slate-950/20">
          <div className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-2">Authenticated As</div>
          <div className="text-xs text-white font-medium truncate mb-1">Administrator</div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 p-4 md:p-6 lg:p-8 overflow-y-auto w-full max-w-7xl mx-auto flex flex-col">
        <header className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 pb-4">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">{activeView}</h1>
            <p className="text-slate-500 text-xs font-medium mt-0.5">{getViewSubtitle()}</p>
          </div>
          <div className="mt-4 sm:mt-0 flex items-center space-x-3">
            <div className="flex items-center space-x-2 bg-white px-3 py-1.5 rounded-full border border-slate-200 shadow-xs">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span className="font-bold text-slate-600 uppercase tracking-widest text-[9px]">Synced</span>
            </div>
            
            <button 
              onClick={onLogout}
              className="flex items-center space-x-1.5 px-3 py-1.5 text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-100 rounded-full transition-colors text-[9px] uppercase font-bold tracking-widest shadow-xs"
            >
              <span>Log Out</span>
              <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path></svg>
            </button>
          </div>
        </header>

        {loading && (
          <div className="flex justify-center items-center h-64 my-auto">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
          </div>
        )}
        
        {error && (
          <div className="bg-rose-50 text-rose-800 p-4 rounded-xl border border-rose-200 shadow-sm mb-6 flex items-center space-x-3">
            <svg className="w-6 h-6 text-rose-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
            <div>
              <h4 className="font-bold text-sm">Connection Failed</h4>
              <p className="text-xs">{error}</p>
            </div>
          </div>
        )}

        {!loading && !error && (
          <div className="flex-1 space-y-6">
            
            {/* 1. OVERVIEW VIEW */}
            {activeView === 'Overview' && (
              <>
                {/* KPI Metrics Cards */}
                {analytics && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Card 1: Revenue */}
                    <div className="bg-white p-4 rounded-xl shadow-xs border border-slate-200/80 flex flex-col justify-center relative overflow-hidden group hover:shadow-md transition-shadow">
                      <div className="absolute top-0 right-0 p-3 opacity-[0.03] group-hover:opacity-[0.08] transition-opacity">
                        <svg className="w-12 h-12 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                      </div>
                      <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mb-1 z-10">Total Revenue</p>
                      <div className="text-3xl font-black text-emerald-600 z-10">
                        <span className="text-xl opacity-60 mr-0.5">$</span>
                        {analytics.totalRevenue?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                    </div>
                    
                    {/* Card 2: Bookings */}
                    <div className="bg-white p-4 rounded-xl shadow-xs border border-slate-200/80 flex flex-col justify-center relative overflow-hidden group hover:shadow-md transition-shadow">
                      <div className="absolute top-0 right-0 p-3 opacity-[0.03] group-hover:opacity-[0.08] transition-opacity">
                        <svg className="w-12 h-12 text-slate-800" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z"></path></svg>
                      </div>
                      <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mb-1 z-10">Completed Bookings</p>
                      <div className="text-3xl font-black text-slate-900 z-10">{analytics.totalAppointments}</div>
                    </div>
                    
                    {/* Card 3: Inventory Alerts */}
                    <div className="bg-white p-4 rounded-xl shadow-xs border border-slate-200/80 flex flex-col justify-center relative overflow-hidden group hover:shadow-md transition-shadow">
                      <div className="absolute top-0 right-0 p-3 opacity-[0.03] group-hover:opacity-[0.08] transition-opacity">
                        <svg className="w-12 h-12 text-slate-800" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"></path></svg>
                      </div>
                      <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mb-1 z-10">Inventory Alerts</p>
                      <div>
                        {analytics.lowStockAlerts && analytics.lowStockAlerts.length > 0 ? (
                          <div className="inline-flex items-center space-x-1.5 bg-rose-50 px-2.5 py-1 rounded border border-rose-150 text-rose-700">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping"></span>
                            <span className="font-extrabold text-xs">{analytics.lowStockAlerts.length} low stock items</span>
                          </div>
                        ) : (
                          <div className="inline-flex items-center space-x-1.5 bg-emerald-50 px-2.5 py-1 rounded border border-emerald-150 text-emerald-700">
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7"></path></svg>
                            <span className="font-extrabold text-xs">Stock Level Healthy</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Two-Column split area: VIP inquiries vs Add Stylist */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start mt-6">
                  
                  {/* VIP event Inquiries */}
                  <div className="lg:col-span-2 space-y-4">
                    <div className="flex justify-between items-center">
                      <h3 className="font-extrabold text-lg text-slate-900 tracking-tight">VIP Event Inquiries</h3>
                      <span className="bg-slate-100 text-slate-600 font-extrabold text-[10px] px-2 py-0.5 rounded-md">Pending Response</span>
                    </div>

                    {eventRequests.length === 0 ? (
                      <div className="bg-white rounded-xl border border-slate-200/80 p-8 text-center shadow-xs">
                        <p className="text-slate-500 text-xs font-semibold">No VIP inquiries found.</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {eventRequests.map(event => (
                          <div key={event.id} className="bg-white rounded-xl shadow-xs border border-slate-200/80 p-4 flex flex-col justify-between hover:shadow-md transition-shadow">
                            <div>
                              <div className="flex justify-between items-start mb-2">
                                <div className="max-w-[70%]">
                                  <h4 className="font-extrabold text-slate-900 text-sm truncate">{event.customer_name}</h4>
                                  <p className="text-[10px] font-bold text-slate-400 truncate">{event.customer_email}</p>
                                </div>
                                <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-widest ${
                                  event.status === 'quoted' || event.quoted_price ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-amber-50 text-amber-700 border border-amber-100'
                                }`}>
                                  {event.status === 'quoted' || event.quoted_price ? 'Quoted' : 'Pending'}
                                </span>
                              </div>

                              <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100/60 grid grid-cols-3 gap-1.5 text-center mb-3">
                                <div>
                                  <span className="block text-[8px] uppercase font-extrabold text-slate-400">Date</span>
                                  <span className="text-[10px] font-bold text-slate-700 truncate block">{new Date(event.event_date).toLocaleDateString(undefined, {month: 'short', day: 'numeric'})}</span>
                                </div>
                                <div>
                                  <span className="block text-[8px] uppercase font-extrabold text-slate-400">Guests</span>
                                  <span className="text-[10px] font-bold text-slate-700">{event.party_size} Pax</span>
                                </div>
                                <div>
                                  <span className="block text-[8px] uppercase font-extrabold text-slate-400">Location</span>
                                  <span className="text-[10px] font-bold text-slate-700 truncate block">{event.location}</span>
                                </div>
                              </div>

                              <div className="mb-4">
                                <span className="block text-[8px] uppercase font-extrabold text-slate-400 mb-0.5">Notes / Vision</span>
                                <p className="text-xs text-slate-600 italic line-clamp-2">"{event.notes || 'No specific requests.'}"</p>
                              </div>
                            </div>

                            <div className="border-t border-slate-100 pt-3">
                              {event.status === 'quoted' || event.quoted_price ? (
                                <div className="bg-emerald-50 border border-emerald-100 text-emerald-700 px-3 py-2 rounded-lg flex items-center justify-between text-xs">
                                  <span className="font-extrabold tracking-wide uppercase text-[9px] flex items-center gap-1">
                                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7"></path></svg>
                                    Quote Dispatched
                                  </span>
                                  <span className="font-black">${event.quoted_price}</span>
                                </div>
                              ) : (
                                <div className="flex items-center space-x-2">
                                  <div className="relative flex-1">
                                    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 font-extrabold text-xs">$</span>
                                    <input 
                                      type="number"
                                      min="1"
                                      value={quoteInputs[event.id] || ''} 
                                      onChange={e => setQuoteInputs(prev => ({ ...prev, [event.id]: e.target.value }))}
                                      placeholder="Quote Amount" 
                                      className="w-full pl-6 pr-2 py-1.5 border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none transition-all text-xs font-bold text-slate-700" 
                                    />
                                  </div>
                                  <button 
                                    onClick={() => handleSendQuote(event.id)}
                                    disabled={!quoteInputs[event.id]}
                                    className="bg-slate-900 text-white px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider hover:bg-indigo-600 hover:shadow-md transition-all disabled:opacity-30 shadow-xs"
                                  >
                                    Send
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Add New Stylist Form Panel */}
                  <div className="bg-white p-5 rounded-xl shadow-xs border border-slate-200/80">
                    <h3 className="font-extrabold text-base text-slate-900 tracking-tight mb-4 flex items-center gap-1.5">
                      <svg className="w-5 h-5 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"></path></svg>
                      Add New Stylist
                    </h3>
                    {stylistSuccess && <div className="mb-4 bg-emerald-50 text-emerald-800 text-[10px] px-3 py-2 rounded-lg border border-emerald-100 font-extrabold uppercase tracking-wide">{stylistSuccess}</div>}
                    
                    <form onSubmit={handleStylistSubmit} className="space-y-3.5">
                      <div>
                        <label className="block text-[9px] uppercase font-bold text-slate-400 tracking-wider mb-1.5">Stylist Full Name</label>
                        <input type="text" required value={newStylist.name} onChange={e => setNewStylist({...newStylist, name: e.target.value})} className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 transition-colors font-medium text-xs text-slate-700" placeholder="e.g. Jane Doe" />
                      </div>
                      <div>
                        <label className="block text-[9px] uppercase font-bold text-slate-400 tracking-wider mb-1.5">Email Access Vector</label>
                        <input type="email" required value={newStylist.email} onChange={e => setNewStylist({...newStylist, email: e.target.value})} className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 transition-colors font-medium text-xs text-slate-700" placeholder="jane@bespoke.com" />
                      </div>
                      <button type="submit" className="w-full bg-slate-900 hover:bg-indigo-600 text-white py-3 mt-1.5 rounded-lg text-[10px] font-black tracking-widest uppercase transition-colors shadow-xs">Authorize Stylist</button>
                    </form>
                  </div>

                </div>
              </>
            )}

            {/* 2. APPOINTMENTS VIEW */}
            {activeView === 'Appointments' && (
              <div className="bg-white rounded-xl shadow-xs border border-slate-200/80 overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 bg-slate-50/50">
                  <div>
                    <h3 className="font-extrabold text-base text-slate-900">Master Schedule</h3>
                    <p className="text-[11px] text-slate-500">Track and dispatch pending stylist bookings.</p>
                  </div>
                  <div className="flex items-center space-x-2 w-full sm:w-auto">
                    {/* Compact Filter Tabs */}
                    <div className="bg-slate-100 p-0.5 rounded-lg flex space-x-0.5 border border-slate-200">
                      {['all', 'upcoming', 'completed', 'cancelled'].map(filter => (
                        <button
                          key={filter}
                          onClick={() => setAdminFilter(filter)}
                          className={`px-3 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider transition-colors whitespace-nowrap ${
                            adminFilter === filter
                              ? 'bg-white text-slate-950 shadow-xs'
                              : 'text-slate-500 hover:text-slate-900'
                          }`}
                        >
                          {filter}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200">
                        <th className="py-2.5 px-4 text-[10px] uppercase tracking-wider font-bold text-slate-500">Client info</th>
                        <th className="py-2.5 px-4 text-[10px] uppercase tracking-wider font-bold text-slate-500">Service Assigned</th>
                        <th className="py-2.5 px-4 text-[10px] uppercase tracking-wider font-bold text-slate-500">Date & Time</th>
                        <th className="py-2.5 px-4 text-[10px] uppercase tracking-wider font-bold text-slate-500">Status</th>
                        <th className="py-2.5 px-4 text-[10px] uppercase tracking-wider font-bold text-slate-500 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(() => {
                        const filtered = [...appointments].sort((a, b) => {
                          const dateA = new Date(`${a.appointment_date}T${a.appointment_time}`);
                          const dateB = new Date(`${b.appointment_date}T${b.appointment_time}`);
                          return dateA - dateB;
                        }).filter(appt => {
                          if (adminFilter === 'upcoming') return appt.status !== 'completed' && appt.status !== 'cancelled';
                          if (adminFilter === 'completed') return appt.status === 'completed';
                          if (adminFilter === 'cancelled') return appt.status === 'cancelled';
                          return true;
                        });
                        return filtered.length === 0 ? (
                          <tr>
                            <td colSpan="5" className="py-10 text-center text-slate-500">
                              <svg className="w-10 h-10 mx-auto text-slate-300 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
                              <span className="font-bold text-sm text-slate-600 block mb-0.5">No Bookings Found</span>
                              <span className="text-xs text-slate-400">No appointments matched the filter tab.</span>
                            </td>
                          </tr>
                        ) : filtered.map(appt => (
                          <tr key={appt.id} className="hover:bg-slate-50/50 transition-colors group text-xs">
                            <td className="py-2 px-4 whitespace-nowrap">
                              <div className="font-extrabold text-slate-900">{appt.customer_name}</div>
                              <div className="text-[10px] text-slate-400 font-medium">{appt.customer_email}</div>
                            </td>
                            <td className="py-2 px-4">
                              <div className="font-extrabold text-indigo-950 bg-indigo-50/80 border border-indigo-100/50 inline-block px-2 py-0.5 rounded text-[11px] mb-0.5">
                                {appt.services?.name || 'Salon Treatment'}
                              </div>
                              <div className="text-[10px] text-slate-400 font-semibold tracking-wide block">
                                ${appt.services?.price || '-'} &bull; {appt.services?.duration_minutes || '-'} min
                              </div>
                            </td>
                            <td className="py-2 px-4 whitespace-nowrap">
                              <div className="font-bold text-slate-900 flex items-center space-x-1.5">
                                <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
                                <span>{new Date(appt.appointment_date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric'})}</span>
                              </div>
                              <div className="text-[10px] text-slate-400 font-bold mt-0.5 ml-5">{appt.appointment_time}</div>
                            </td>
                            <td className="py-2 px-4 whitespace-nowrap">
                              <span className={`inline-flex items-center px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-widest ${
                                appt.status === 'approved' ? 'bg-emerald-50 text-emerald-800 border border-emerald-100' :
                                appt.status === 'completed' ? 'bg-blue-50 text-blue-800 border border-blue-100' :
                                appt.status === 'cancelled' ? 'bg-rose-50 text-rose-800 border border-rose-100' :
                                'bg-amber-50 text-amber-800 border border-amber-100'
                              }`}>
                                <span className={`w-1 h-1 rounded-full mr-1.5 ${
                                  appt.status === 'approved' ? 'bg-emerald-500' :
                                  appt.status === 'completed' ? 'bg-blue-500' :
                                  appt.status === 'cancelled' ? 'bg-rose-500' : 'bg-amber-500'
                                }`}></span>
                                {appt.status || 'pending'}
                              </span>
                            </td>
                            <td className="py-2 px-4 text-right whitespace-nowrap">
                              {appt.status === 'completed' ? (
                                <span className="inline-block px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wide bg-slate-100 text-slate-500 rounded">
                                  Archived
                                </span>
                              ) : (
                                <div className="flex justify-end space-x-1 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                                  <button 
                                    onClick={() => handleStatusChange(appt.id, 'approved')}
                                    disabled={appt.status === 'approved'}
                                    className="px-2.5 py-1 border border-slate-200 text-[10px] font-extrabold rounded bg-white hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-250 transition-colors shadow-xs disabled:opacity-40 disabled:cursor-not-allowed"
                                  >
                                    Approve
                                  </button>
                                  <button 
                                    onClick={() => handleStatusChange(appt.id, 'cancelled')}
                                    disabled={appt.status === 'cancelled'}
                                    className="px-2.5 py-1 text-[10px] font-extrabold rounded text-white bg-rose-600 hover:bg-rose-700 transition-colors shadow-xs disabled:opacity-40 disabled:cursor-not-allowed"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        ));
                      })()}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 3. RETAIL ORDERS VIEW */}
            {activeView === 'Retail Orders' && (
              <div className="bg-white rounded-xl shadow-xs border border-slate-200/80 p-5">
                <div className="flex justify-between items-center mb-4 border-b border-slate-100 pb-2">
                  <h3 className="font-extrabold text-base text-slate-900">Active Shipments</h3>
                  <span className="bg-indigo-50 text-indigo-700 font-extrabold text-[10px] px-2.5 py-0.5 rounded border border-indigo-100">{orders.length} Invoices</span>
                </div>

                {orders.length === 0 ? (
                  <p className="text-slate-400 font-semibold text-xs text-center py-10">No retail orders found in the database.</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {orders.map(order => (
                      <div key={order.id} className="border border-slate-200/80 rounded-xl p-4 flex flex-col justify-between hover:shadow-md transition-all bg-white relative">
                        <div>
                          <div className="flex justify-between items-start mb-2">
                            <div className="max-w-[70%]">
                              <h3 className="font-extrabold text-slate-900 text-xs truncate" title={order.customer_email}>{order.customer_email}</h3>
                              <div className="text-[10px] text-slate-400 font-bold">{new Date(order.created_at).toLocaleString(undefined, {month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'})}</div>
                            </div>
                            <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-widest ${order.status === 'completed' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-amber-50 text-amber-700 border border-amber-100'}`}>
                              {order.status}
                            </span>
                          </div>

                          <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100 my-3 text-xs">
                            <ul className="space-y-1">
                              {order.order_items?.map(item => (
                                <li key={item.id} className="flex justify-between border-b border-slate-100 pb-1 last:border-0 last:pb-0 font-medium text-slate-600">
                                  <span className="truncate pr-2">{item.quantity}x {item.product?.name || `Retail Item`}</span>
                                  <span className="font-extrabold text-slate-900">${item.price_at_purchase}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>

                        <div className="flex justify-between items-center mt-2 border-t border-slate-50 pt-2.5">
                          <span className="font-black text-base text-slate-900">${order.total_amount}</span>
                          {order.status === 'pending' && (
                            <button 
                              onClick={() => handleFulfillOrder(order.id)} 
                              className="bg-slate-900 hover:bg-emerald-600 text-white px-3.5 py-1.5 rounded-lg uppercase tracking-wider text-[9px] font-black transition-colors shadow-xs"
                            >
                              Dispatch Order
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 4. WAREHOUSE VIEW */}
            {activeView === 'Warehouse' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                
                {/* Inventory List */}
                <div className="lg:col-span-2 space-y-4">
                  <div className="flex justify-between items-center mb-1">
                    <h3 className="font-extrabold text-lg text-slate-900">Inventory Catalog</h3>
                    <span className="bg-slate-100 text-slate-600 font-extrabold text-[10px] px-2 py-0.5 rounded-md">Realtime Stock</span>
                  </div>

                  <div className="bg-white border border-slate-200/80 rounded-xl p-4 shadow-xs">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {products.map(p => (
                        <div key={p.id} className="border border-slate-150 rounded-xl p-3.5 flex flex-col justify-between bg-slate-50/30 hover:shadow-xs transition-shadow">
                          <div>
                            <div className="flex justify-between items-start mb-1">
                              <h3 className="font-extrabold text-sm text-slate-900 truncate pr-2" title={p.name}>{p.name}</h3>
                              <div className="text-slate-900 font-black text-xs">${(p.price || 0).toFixed(2)}</div>
                            </div>
                            <div className="mb-4 mt-1">
                              {p.stock_quantity < 10 ? (
                                <div className="bg-rose-50 border border-rose-100 text-rose-700 px-2 py-0.5 rounded text-[9px] font-black inline-flex items-center space-x-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping"></span>
                                  <span>LOW STOCK: {p.stock_quantity} left</span>
                                </div>
                              ) : (
                                <div className="bg-slate-100 border border-slate-200 text-slate-600 px-2 py-0.5 rounded text-[9px] font-extrabold inline-block">
                                  Stock Quantity: {p.stock_quantity}
                                </div>
                              )}
                            </div>
                          </div>
                          <button onClick={() => handleRestock(p.id, p.name)} className="w-full bg-slate-900 hover:bg-indigo-600 text-white py-2 rounded-lg uppercase tracking-wider text-[9px] font-bold transition-colors shadow-xs">
                            Restock Shipment
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Add Product Form */}
                <div className="bg-white p-5 rounded-xl shadow-xs border border-slate-200/80">
                  <h3 className="font-extrabold text-base text-slate-900 tracking-tight mb-4 flex items-center gap-1.5">
                    <svg className="w-5 h-5 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"></path></svg>
                    Add Retail Product
                  </h3>
                  {productSuccess && <div className="mb-4 bg-emerald-50 text-emerald-800 text-[10px] px-3 py-2 rounded-lg border border-emerald-100 font-extrabold uppercase tracking-wide">{productSuccess}</div>}
                  
                  <form onSubmit={handleProductSubmit} className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[9px] uppercase font-bold text-slate-400 tracking-wider mb-1">Product Name</label>
                        <input type="text" required value={newProduct.name} onChange={e => setNewProduct({...newProduct, name: e.target.value})} className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 transition-colors font-semibold text-xs text-slate-700" placeholder="Pomade" />
                      </div>
                      <div>
                        <label className="block text-[9px] uppercase font-bold text-slate-400 tracking-wider mb-1">Price ($)</label>
                        <input type="number" step="0.01" required value={newProduct.price} onChange={e => setNewProduct({...newProduct, price: e.target.value})} className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 transition-colors font-semibold text-xs text-slate-700" placeholder="45.00" />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[9px] uppercase font-bold text-slate-400 tracking-wider mb-1">Initial Stock</label>
                        <input type="number" required value={newProduct.stock_quantity} onChange={e => setNewProduct({...newProduct, stock_quantity: e.target.value})} className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 transition-colors font-semibold text-xs text-slate-700" placeholder="100" />
                      </div>
                      <div>
                        <label className="block text-[9px] uppercase font-bold text-slate-400 tracking-wider mb-1">Image URL</label>
                        <input type="url" required value={newProduct.image_url} onChange={e => setNewProduct({...newProduct, image_url: e.target.value})} className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 transition-colors font-semibold text-xs text-slate-700" placeholder="https://..." />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[9px] uppercase font-bold text-slate-400 tracking-wider mb-1">Description</label>
                      <textarea required value={newProduct.description} onChange={e => setNewProduct({...newProduct, description: e.target.value})} className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 transition-colors resize-none h-14 font-semibold text-xs text-slate-700" placeholder="Brief details..."></textarea>
                    </div>
                    <button type="submit" className="w-full bg-slate-900 hover:bg-indigo-600 text-white py-3 mt-2 rounded-lg text-[10px] font-black tracking-widest uppercase transition-colors shadow-xs">Sync to Inventory</button>
                  </form>
                </div>

              </div>
            )}

            {/* 5. SERVICES MENU VIEW */}
            {activeView === 'Services Menu' && (
              <div className="bg-white rounded-xl shadow-xs border border-slate-200/80 p-5">
                <div className="flex justify-between items-center mb-4 border-b border-slate-100 pb-2">
                  <h3 className="font-extrabold text-base text-slate-900">Bespoke Treatment Menu</h3>
                  <span className="bg-indigo-50 text-indigo-700 font-extrabold text-[10px] px-2.5 py-0.5 rounded border border-indigo-100">{services.length} Active Services</span>
                </div>

                {services.length === 0 ? (
                  <p className="text-slate-400 font-semibold text-xs text-center py-10">No salon services found in database.</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {services.map(service => (
                      <div key={service.id} className="border border-slate-200/80 rounded-xl p-4 bg-slate-50/20 hover:shadow-xs transition-shadow flex flex-col justify-between">
                        <div>
                          <div className="flex justify-between items-start mb-1.5">
                            <h4 className="font-black text-slate-900 text-sm">{service.name}</h4>
                            <span className="bg-slate-100 text-slate-600 text-[9px] font-black px-2 py-0.5 rounded uppercase tracking-wider">{service.category || 'General'}</span>
                          </div>
                          <p className="text-xs text-slate-500 font-semibold mb-3">{service.description || 'No custom description provided.'}</p>
                        </div>
                        <div className="flex justify-between items-center border-t border-slate-100/85 pt-3">
                          <span className="text-xs text-slate-400 font-bold uppercase tracking-wider flex items-center">
                            <svg className="w-3.5 h-3.5 text-slate-400 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                            {service.duration_minutes} Minutes
                          </span>
                          <span className="text-base font-black text-indigo-650">${service.price}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 6. CLIENT BASE VIEW */}
            {activeView === 'Client Base' && (
              <div className="bg-white rounded-xl shadow-xs border border-slate-200/80 overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 flex justify-between items-center bg-slate-50/50">
                  <div>
                    <h3 className="font-extrabold text-base text-slate-900">CRM Directory</h3>
                    <p className="text-[11px] text-slate-500 font-medium">Database profiles aggregated from booking activity.</p>
                  </div>
                  <span className="bg-indigo-50 text-indigo-700 font-extrabold text-[10px] px-2.5 py-0.5 rounded border border-indigo-100">{clients.length} Profiles</span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200">
                        <th className="py-2.5 px-4 text-[10px] uppercase tracking-wider font-bold text-slate-500">Client details</th>
                        <th className="py-2.5 px-4 text-[10px] uppercase tracking-wider font-bold text-slate-500">Appointments</th>
                        <th className="py-2.5 px-4 text-[10px] uppercase tracking-wider font-bold text-slate-500">Estimated Spending</th>
                        <th className="py-2.5 px-4 text-[10px] uppercase tracking-wider font-bold text-slate-500">Last booking date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {clients.length === 0 ? (
                        <tr>
                          <td colSpan="4" className="py-10 text-center text-slate-500">
                            <span className="font-bold text-sm text-slate-600 block mb-0.5">No Client Profiles</span>
                            <span className="text-xs text-slate-400">Complete appointments to start populating the CRM index.</span>
                          </td>
                        </tr>
                      ) : clients.map((client, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/50 transition-colors text-xs">
                          <td className="py-2.5 px-4 whitespace-nowrap">
                            <div className="font-extrabold text-slate-900">{client.name}</div>
                            <div className="text-[10px] text-slate-400 font-medium">{client.email}</div>
                          </td>
                          <td className="py-2.5 px-4 whitespace-nowrap font-bold text-slate-700">
                            {client.bookingsCount} booking(s)
                          </td>
                          <td className="py-2.5 px-4 whitespace-nowrap font-extrabold text-emerald-650">
                            ${client.totalSpent.toFixed(2)}
                          </td>
                          <td className="py-2.5 px-4 whitespace-nowrap text-slate-400 font-medium">
                            {client.lastAppointment ? (
                              <span>
                                {new Date(client.lastAppointment).toLocaleDateString(undefined, {month: 'short', day: 'numeric', year: 'numeric'})} at{' '}
                                {new Date(client.lastAppointment).toLocaleTimeString(undefined, {hour: '2-digit', minute:'2-digit'})}
                              </span>
                            ) : (
                              <span className="italic">N/A</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

          </div>
        )}
      </main>
    </div>
  );
}
