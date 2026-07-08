import { useEffect, useState } from 'react'
import { useStore } from './store'
import TimeSlotPicker from './TimeSlotPicker'

export default function Storefront({ onOpenLogin, onLogout, session }) {
  const { services, loading, error, setServices, setError } = useStore()
  
  // Booking Form State
  const [selectedService, setSelectedService] = useState(null)
  const [customerEmail, setCustomerEmail] = useState('')
  const [formData, setFormData] = useState({ name: '', date: '', time: '' })
  const [selectedStylistEmail, setSelectedStylistEmail] = useState('')
  const [stylists, setStylists] = useState([])
  const [submitStatus, setSubmitStatus] = useState('idle') // 'idle' | 'loading' | 'success' | 'error'
  const [submitError, setSubmitError] = useState('')
  const [bookingError, setBookingError] = useState(null)

  useEffect(() => {
    fetch('http://localhost:3000/api/services', { headers: { 'Content-Type': 'application/json', 'x-salon-id': 'ea87a95a-484a-46df-a419-e12d951f58a0' } })
      .then((res) => {
        if (!res.ok) throw new Error('Failed to fetch services. Ensure the backend is active.')
        return res.json()
      })
      .then((data) => {
        if (data && data.error) throw new Error(data.error)
        setServices(Array.isArray(data) ? data : [])
      })
      .catch((err) => setError(err.message))
  }, [setServices, setError])

  useEffect(() => {
    fetch('http://localhost:3000/api/stylists', { headers: { 'Content-Type': 'application/json', 'x-salon-id': 'ea87a95a-484a-46df-a419-e12d951f58a0' } })
      .then((res) => res.json())
      .then((data) => {
        if (!data.error) setStylists(Array.isArray(data) ? data : [])
      })
      .catch((err) => console.error('Failed to pre-fetch stylist roles:', err))
  }, [])

  const handleBookClick = (service) => {
    setSelectedService(service)
    setFormData({ name: '', date: '', time: '' })
    setCustomerEmail(session?.user?.email || '')
    setSelectedStylistEmail('')
    setSubmitStatus('idle')
    setSubmitError('')
    setBookingError(null)
  }

  const handleCloseModal = () => {
    setSelectedService(null)
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
    // Clear booking error visually when user inputs a newly adjusted time
    if (name === 'time') {
      setBookingError(null)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitStatus('loading')
    setSubmitError('')

    try {
      const response = await fetch('http://localhost:3000/api/appointments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-salon-id': 'ea87a95a-484a-46df-a419-e12d951f58a0'
        },
        body: JSON.stringify({
          service_id: selectedService.id,
          customer_name: formData.name,
          customer_email: customerEmail,
          appointment_date: formData.date,
          appointment_time: formData.time,
          stylist_email: selectedStylistEmail
        })
      })

      const data = await response.json()

      if (!response.ok) {
        if (response.status === 409) {
          setBookingError(data.error)
          setSubmitStatus('idle')
          return
        }
        throw new Error(data.error || 'Failed to reserve appointment.')
      }

      setSubmitStatus('success')
    } catch (err) {
      setSubmitError(err.message)
      setSubmitStatus('error')
    }
  }

  // Beautifully group the fetched services under categories dynamically
  const groupedServices = services.reduce((acc, service) => {
    const cat = service.category || 'Other'
    if (!acc[cat]) acc[cat] = []
    acc[cat].push(service)
    return acc
  }, {})

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#2C2C2B] font-sans selection:bg-[#D4CFCD] selection:text-[#2C2C2B]">
      
      {/* Hero Header */}
      <header className="pt-16 pb-24 px-6 text-center">
        <p className="tracking-[0.25em] text-xs uppercase mb-6 text-[#8C857B] font-semibold">Bespoke Haircare</p>
        <h1 className="text-6xl md:text-8xl font-serif font-light tracking-tight mb-8">Service Menu</h1>
        <div className="w-16 h-[1px] bg-[#8C857B] mx-auto"></div>
      </header>

      {/* Dynamic Content */}
      <main className="max-w-4xl mx-auto px-6 pb-40">
        
        {/* Loading State */}
        {loading && (
          <div className="flex justify-center items-center py-24">
            <div className="flex flex-col items-center">
              <div className="w-8 h-8 border-b border-[#2C2C2B] rounded-full animate-spin mb-6"></div>
              <p className="text-[#8C857B] font-serif italic text-xl">Curating our offerings...</p>
            </div>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="text-center py-24">
            <div className="border border-rose-200 bg-rose-50 max-w-xl mx-auto p-8 shadow-sm">
              <h3 className="font-serif text-2xl text-rose-900 mb-2">Unable to Load Services</h3>
              <p className="text-rose-700 font-light text-sm">{error}</p>
            </div>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && Object.keys(groupedServices).length === 0 && (
          <div className="text-center py-24">
            <p className="text-[#8C857B] font-serif italic text-2xl">We are meticulously updating our menu. Please check back shortly.</p>
          </div>
        )}

        {/* Data Mapping Output */}
        {!loading && !error && Object.entries(groupedServices).map(([category, items]) => (
          <div key={category} className="mb-24 last:mb-0">
            <h2 className="text-3xl font-serif mb-12 text-center relative overflow-hidden">
              <span className="bg-[#FAF9F6] px-8 relative z-10 capitalize tracking-wide">{category}</span>
              <div className="absolute top-1/2 left-0 w-full h-[1px] bg-[#EAE6E1]"></div>
            </h2>
            
            <div className="space-y-12">
              {items.map((service) => (
                <div key={service.id || service.name} className="group flex flex-col md:flex-row justify-between items-start border-b border-[#EAE6E1] pb-12 last:border-0 hover:border-[#8C857B] transition-colors duration-500">
                  
                  {/* Service Detail */}
                  <div className="md:w-2/3 md:pr-12 w-full">
                    <div className="flex justify-between items-baseline mb-3">
                      <h3 className="text-3xl font-serif text-[#1A1A1A] group-hover:text-[#8C857B] transition-colors duration-300">
                        {service.name || 'Unnamed Service'}
                      </h3>
                      <span className="md:hidden text-2xl font-serif text-[#1A1A1A]">${service.price || '0'}</span>
                    </div>
                    <p className="text-[#6D6864] leading-relaxed mb-6 font-light text-[15px]">
                      {service.description || 'A relaxing and restorative treatment curated exclusively for you.'}
                    </p>
                    <div className="flex items-center space-x-6 text-xs tracking-widest text-[#8C857B] uppercase font-semibold">
                      <span className="flex items-center gap-2">
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                        {service.duration_minutes || '60'} min
                      </span>
                    </div>
                  </div>
                  
                  {/* Desktop Right Side */}
                  <div className="hidden md:flex flex-col items-end justify-between w-1/3 h-full">
                    <span className="text-3xl font-serif text-[#1A1A1A] mb-8 pb-1">${service.price || '0'}</span>
                    <button 
                      onClick={() => handleBookClick(service)}
                      className="border border-[#2C2C2B] text-[#2C2C2B] px-8 py-3.5 text-xs tracking-[0.2em] uppercase hover:bg-[#2C2C2B] hover:text-[#FAF9F6] transition-all duration-500 w-full text-center"
                    >
                      Book Now
                    </button>
                  </div>
                  
                  {/* Mobile Right Side */}
                  <div className="md:hidden mt-8 w-full">
                    <button 
                      onClick={() => handleBookClick(service)}
                      className="w-full border border-[#2C2C2B] text-[#2C2C2B] px-6 py-4 text-xs tracking-[0.2em] uppercase hover:bg-[#2C2C2B] hover:text-[#FAF9F6] transition-all duration-500"
                    >
                      Book Now
                    </button>
                  </div>

                </div>
              ))}
            </div>
          </div>
        ))}
      </main>
      
      {/* Footer */}
      <footer className="border-t border-[#EAE6E1] py-12 text-center">
         <p className="text-[#8C857B] text-xs tracking-[0.2em] uppercase">© 2024 Bespoke Haircare</p>
      </footer>

      {/* Booking Modal Overlay */}
      {selectedService && (
        <div className="fixed inset-0 z-50 flex items-start justify-center p-4 overflow-y-auto min-h-screen pb-20 pt-10">
          <div className="fixed inset-0 bg-[#2C2C2B]/80 backdrop-blur-sm transition-opacity" onClick={handleCloseModal}></div>
          <div className="relative bg-[#FAF9F6] w-full max-w-lg p-10 shadow-2xl z-10 border border-[#EAE6E1]">
            <button onClick={handleCloseModal} className="absolute top-6 right-6 text-[#8C857B] hover:text-[#2C2C2B] transition-colors">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M6 18L18 6M6 6l12 12"></path></svg>
            </button>
            
            <h3 className="font-serif text-4xl mb-3 text-[#1A1A1A]">Reserve</h3>
            <p className="text-[#6D6864] text-sm mb-10 pb-6 border-b border-[#EAE6E1]">
              For <span className="text-[#2C2C2B] font-semibold">{selectedService.name}</span> (${selectedService.price} &bull; {selectedService.duration_minutes} min)
            </p>

            {submitStatus === 'success' ? (
              <div className="text-center py-6">
                <div className="w-16 h-16 bg-[#EAE6E1] rounded-full flex items-center justify-center mx-auto mb-6">
                  <svg className="w-8 h-8 text-[#2C2C2B]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M5 13l4 4L19 7"></path></svg>
                </div>
                <h4 className="font-serif text-3xl text-[#1A1A1A] mb-3">Confirmed.</h4>
                <p className="text-[#6D6864] mb-10 font-light text-base leading-relaxed">
                  We look forward to hosting you, {formData.name}. Your appointment is reserved for {formData.date} at {formData.time}.
                </p>
                <button onClick={handleCloseModal} className="border border-[#2C2C2B] text-[#2C2C2B] px-8 py-4 text-xs tracking-[0.2em] uppercase hover:bg-[#2C2C2B] hover:text-[#FAF9F6] transition-all duration-300 w-full">
                  Return to Menu
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-8">
                <div>
                  <label className="block text-xs tracking-widest text-[#8C857B] uppercase font-semibold mb-3">Full Name</label>
                  <input required name="name" value={formData.name} onChange={handleInputChange} type="text" className="w-full bg-transparent border-b border-[#D4CFCD] focus:border-[#2C2C2B] outline-none py-2 text-[#2C2C2B] font-light transition-colors" placeholder="Jane Doe" disabled={submitStatus==='loading'} />
                </div>
                <div>
                  <label className="block text-xs tracking-widest text-[#8C857B] uppercase font-semibold mb-3">Email Address</label>
                  <input required value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} type="email" className="w-full bg-transparent border-b border-[#D4CFCD] focus:border-[#2C2C2B] outline-none py-2 text-[#2C2C2B] font-light transition-colors" placeholder="jane@example.com" disabled={submitStatus==='loading'} />
                </div>
                <div className="mb-4">
                  <label className="block text-xs tracking-widest text-[#8C857B] uppercase font-semibold mb-3">Stylist</label>
                  <div className="relative">
                    <select 
                      required 
                      value={selectedStylistEmail} 
                      onChange={(e) => setSelectedStylistEmail(e.target.value)} 
                      className="w-full bg-transparent border-b border-[#D4CFCD] focus:border-[#2C2C2B] outline-none py-2 text-[#2C2C2B] font-light transition-colors appearance-none cursor-pointer"
                      disabled={submitStatus==='loading'}
                    >
                      <option value="" disabled>Select your preferred stylist</option>
                      {stylists.map(s => (
                        <option key={s.email} value={s.email}>{s.email}</option>
                      ))}
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-[#8C857B]">
                      <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"/></svg>
                    </div>
                  </div>
                </div>
                <div>
                  <label className="block text-xs tracking-widest text-[#8C857B] uppercase font-semibold mb-3">Date</label>
                  <input required name="date" value={formData.date} onChange={handleInputChange} type="date" className="w-full bg-transparent border-b border-[#D4CFCD] focus:border-[#2C2C2B] outline-none py-2 text-[#2C2C2B] font-light transition-colors" disabled={submitStatus==='loading'} />
                </div>
                <div>
                  <label className="block text-xs tracking-widest text-[#8C857B] uppercase font-semibold mb-3">Available Times</label>
                  {selectedService ? (
                    <TimeSlotPicker 
                      selectedDate={formData.date}
                      stylistEmail={selectedStylistEmail}
                      serviceDuration={selectedService.duration_minutes || 30}
                      onTimeSelect={(time) => {
                        setFormData(prev => ({ ...prev, time }));
                        setBookingError(null);
                      }}
                    />
                  ) : (
                    <p className="text-[#8C857B] text-sm italic">Select a service to view available times.</p>
                  )}
                </div>

                {submitStatus === 'error' && (
                  <p className="text-rose-700 text-sm italic">{submitError}</p>
                )}

                {bookingError && (
                  <div className="bg-rose-50 border border-rose-200 text-rose-900 p-6 mt-4 flex items-start space-x-4 shadow-sm animate-fade-in transition-all">
                    <svg className="w-6 h-6 text-rose-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
                    <div>
                      <h4 className="font-bold text-xs tracking-widest uppercase mb-1">Time Slot Unavailable</h4>
                      <p className="text-sm font-medium leading-relaxed opacity-95">{bookingError}</p>
                    </div>
                  </div>
                )}

                <button disabled={submitStatus === 'loading'} type="submit" className="border border-[#2C2C2B] bg-[#2C2C2B] text-[#FAF9F6] px-8 py-4 text-xs tracking-[0.2em] uppercase hover:bg-transparent hover:text-[#2C2C2B] transition-all duration-500 w-full mt-6 disabled:opacity-50">
                  {submitStatus === 'loading' ? 'Processing...' : 'Confirm Reservation'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
