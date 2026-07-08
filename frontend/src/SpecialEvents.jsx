import { useState, useEffect } from 'react'

export default function SpecialEvents({ session }) {
  const [formData, setFormData] = useState({
    customer_name: '',
    customer_email: '',
    event_date: '',
    location: '',
    party_size: '',
    notes: ''
  })
  
  const [status, setStatus] = useState('idle') // 'idle' | 'loading' | 'success' | 'error'
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    if (session?.user?.email) {
      setFormData(prev => ({ ...prev, customer_email: session.user.email }))
    }
  }, [session])

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setStatus('loading')
    setErrorMsg('')

    try {
      const res = await fetch('http://localhost:3000/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-salon-id': 'ea87a95a-484a-46df-a419-e12d951f58a0' },
        body: JSON.stringify(formData)
      });
      
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to submit inquiry.')
      
      setStatus('success')
    } catch(err) {
      setErrorMsg(err.message)
      setStatus('error')
    }
  }

  return (
    <div className="bg-[#FAF9F6] min-h-screen font-sans text-[#2C2C2B]">
      
      {/* Hero Section */}
      <section className="relative pt-24 pb-32 px-6 flex flex-col items-center justify-center text-center overflow-hidden">
        {/* Abstract luxury background elements */}
        <div className="absolute top-10 left-10 w-64 h-64 bg-[#EAE6E1] rounded-full mix-blend-multiply filter blur-3xl opacity-50"></div>
        <div className="absolute top-0 right-10 w-72 h-72 bg-[#D4CFCD] rounded-full mix-blend-multiply filter blur-3xl opacity-50"></div>
        
        <div className="relative z-10 max-w-4xl mx-auto">
          <p className="text-[#8C857B] text-xs tracking-[0.3em] uppercase font-bold mb-6">VIP & Bridal Collections</p>
          <h1 className="text-5xl md:text-7xl font-serif font-light tracking-tight text-[#1A1A1A] mb-8 leading-tight">
            Curating Unforgettable <br className="hidden md:block" /> Masterpieces.
          </h1>
          <p className="text-xl font-light text-[#6D6864] max-w-2xl mx-auto leading-relaxed">
            From exclusive bridal parties to high-profile editorials, our master stylists travel the globe to deliver unparalleled artistry for your most monumental events.
          </p>
        </div>
      </section>

      {/* Inquiry Form */}
      <section className="max-w-3xl mx-auto px-6 pb-40 relative z-10">
        <div className="bg-white border border-[#EAE6E1] p-10 md:p-16 shadow-2xl relative shadow-[#2C2C2B]/5">
          <div className="absolute -top-4 -left-4 w-24 h-24 border-t border-l border-[#8C857B] opacity-30"></div>
          <div className="absolute -bottom-4 -right-4 w-24 h-24 border-b border-r border-[#8C857B] opacity-30"></div>

          {status === 'success' ? (
            <div className="text-center py-16">
              <div className="w-20 h-20 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-8 shadow-sm">
                <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M5 13l4 4L19 7"></path></svg>
              </div>
              <h2 className="text-4xl font-serif text-[#1A1A1A] mb-4">Inquiry Sent!</h2>
              <p className="text-[#6D6864] text-lg font-light leading-relaxed max-w-md mx-auto">
                Thank you for considering Bespoke. Our creative director will review your vision and email you a luxury custom quote within <span className="font-semibold text-[#2C2C2B]">24 hours</span>.
              </p>
            </div>
          ) : (
            <>
              <header className="mb-12 text-center">
                 <h2 className="text-3xl font-serif text-[#1A1A1A] mb-4">Request a Consultation</h2>
                 <p className="text-[#8C857B] text-sm font-light">Please provide the details of your upcoming event below.</p>
              </header>

              {status === 'error' && (
                <div className="mb-8 bg-rose-50 border border-rose-200 text-rose-700 p-4 rounded-md text-sm text-center font-bold">
                  {errorMsg}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div>
                    <label className="block text-[10px] tracking-widest text-[#8C857B] uppercase font-bold mb-3">Full Name</label>
                    <input required disabled={status === 'loading'} type="text" name="customer_name" value={formData.customer_name} onChange={handleInputChange} className="w-full bg-transparent border-b border-[#D4CFCD] focus:border-[#2C2C2B] outline-none py-2 text-[#2C2C2B] font-light transition-colors p-1" placeholder="Jane Doe" />
                  </div>
                  <div>
                    <label className="block text-[10px] tracking-widest text-[#8C857B] uppercase font-bold mb-3">Email Address</label>
                    <input required disabled={status === 'loading' || !!session?.user?.email} type="email" name="customer_email" value={formData.customer_email} onChange={handleInputChange} className="w-full bg-transparent border-b border-[#D4CFCD] focus:border-[#2C2C2B] outline-none py-2 text-[#2C2C2B] font-light transition-colors p-1 disabled:opacity-50 disabled:cursor-not-allowed" placeholder="jane@example.com" />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div>
                    <label className="block text-[10px] tracking-widest text-[#8C857B] uppercase font-bold mb-3">Event Date</label>
                    <input required disabled={status === 'loading'} type="date" name="event_date" value={formData.event_date} onChange={handleInputChange} className="w-full bg-transparent border-b border-[#D4CFCD] focus:border-[#2C2C2B] outline-none py-2 text-[#2C2C2B] font-light transition-colors p-1" />
                  </div>
                  <div>
                    <label className="block text-[10px] tracking-widest text-[#8C857B] uppercase font-bold mb-3">Bridal Party Size</label>
                    <input required disabled={status === 'loading'} type="number" min="1" max="50" name="party_size" value={formData.party_size} onChange={handleInputChange} className="w-full bg-transparent border-b border-[#D4CFCD] focus:border-[#2C2C2B] outline-none py-2 text-[#2C2C2B] font-light transition-colors p-1" placeholder="4" />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] tracking-widest text-[#8C857B] uppercase font-bold mb-3">Event Location / Venue</label>
                  <input required disabled={status === 'loading'} type="text" name="location" value={formData.location} onChange={handleInputChange} className="w-full bg-transparent border-b border-[#D4CFCD] focus:border-[#2C2C2B] outline-none py-2 text-[#2C2C2B] font-light transition-colors p-1" placeholder="e.g. The Plaza Hotel, NYC" />
                </div>

                <div>
                  <label className="block text-[10px] tracking-widest text-[#8C857B] uppercase font-bold mb-3">Inspiration & Vision (Notes)</label>
                  <textarea disabled={status === 'loading'} name="notes" value={formData.notes} onChange={handleInputChange} rows="4" className="w-full bg-transparent border border-[#D4CFCD] focus:border-[#2C2C2B] outline-none p-4 text-[#2C2C2B] transition-colors" placeholder="Tell us about the aesthetics, color palettes, or any specific styling requests..."></textarea>
                </div>

                <div className="pt-6">
                  <button disabled={status === 'loading'} type="submit" className="w-full bg-[#1A1A1A] text-[#FAF9F6] border border-[#1A1A1A] py-5 text-xs tracking-[0.2em] font-bold uppercase hover:bg-transparent hover:text-[#1A1A1A] transition-colors duration-500 disabled:opacity-50 shadow-lg hover:shadow-none">
                    {status === 'loading' ? 'Submitting...' : 'Request Official Quote'}
                  </button>
                </div>
              </form>
            </>
          )}

        </div>
      </section>

    </div>
  )
}
