import { useEffect, useState } from 'react'
import Storefront from './Storefront'
import AdminDashboard from './AdminDashboard'
import StylistDashboard from './StylistDashboard'
import ClientDashboard from './ClientDashboard'
import SpecialEvents from './SpecialEvents'
import Portfolio from './Portfolio'
import Shop from './Shop'
import CartDrawer from './CartDrawer'
import { supabase } from './supabaseClient'
import useCartStore from './store/useCartStore'

function App() {
  const [session, setSession] = useState(null)
  const [role, setRole] = useState(null) // 'owner' | 'client'
  const [loading, setLoading] = useState(true)
  const [showLoginModal, setShowLoginModal] = useState(false)
  const [currentPublicView, setCurrentPublicView] = useState('services') // 'services' | 'shop'
  const [isCartOpen, setIsCartOpen] = useState(false)
  
  const cart = useCartStore((state) => state.cart)
  const cartItemCount = cart.reduce((total, item) => total + item.quantity, 0)
  
  // Login State
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authError, setAuthError] = useState('')
  const [authLoading, setAuthLoading] = useState(false)
  const [isSignUp, setIsSignUp] = useState(false)

  const handleAuth = async (e) => {
    e.preventDefault()
    setAuthLoading(true)
    setAuthError('')
    
    let error;
    if (isSignUp) {
      const res = await supabase.auth.signUp({ email, password })
      error = res.error
    } else {
      const res = await supabase.auth.signInWithPassword({ email, password })
      error = res.error
    }

    if (error) {
      setAuthError(error.message)
      setAuthLoading(false)
    } else {
      setShowLoginModal(false)
      setAuthLoading(false)
    }
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    setRole(null)
    setCurrentPublicView('services')
  }

  useEffect(() => {
    const fetchRole = async (userEmail) => {
      try {
        const res = await fetch(`http://localhost:3000/api/auth/role/${encodeURIComponent(userEmail)}`, { headers: { 'Content-Type': 'application/json', 'x-salon-id': 'ea87a95a-484a-46df-a419-e12d951f58a0' } })
        if (!res.ok) throw new Error('Role fetch request failed')
        const data = await res.json()
        setRole(data.role || 'client')
      } catch (err) {
        console.error('Validation error:', err)
        setRole('client')
      }
      setLoading(false)
    }

    // 1. Check active session on initial load
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      if (session?.user?.email) {
        fetchRole(session.user.email)
      } else {
        setLoading(false)
      }
    })

    // 2. Listen to real-time Auth events
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      if (session?.user?.email) {
        setLoading(true)
        fetchRole(session.user.email)
      } else {
        setRole(null) // Reset on logout
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center">
        <div className="w-8 h-8 border-b-2 border-[#2C2C2B] rounded-full animate-spin"></div>
      </div>
    )
  }

  return (
    <>
      {role === 'owner' ? (
        <AdminDashboard onLogout={handleLogout} session={session} />
      ) : role === 'stylist' ? (
        <StylistDashboard email={session?.user?.email} onLogout={handleLogout} />
      ) : (
        <div className="min-h-screen bg-[#FAF9F6] text-[#2C2C2B] font-sans pt-20">
          
          {/* Top Navigation Bar */}
          <nav className="fixed top-0 left-0 right-0 z-40 bg-[#FAF9F6]/90 backdrop-blur-sm border-b border-[#EAE6E1]">
            <div className="max-w-7xl mx-auto px-6 h-20 flex justify-between items-center">
              <div className="text-[#1A1A1A] font-serif text-2xl tracking-wide font-medium">Bespoke.</div>
              
              <div className="flex space-x-12 items-center">
                <button 
                  onClick={() => setCurrentPublicView('services')}
                  className={`text-[10px] uppercase tracking-[0.2em] font-bold transition-all duration-300 border-b ${currentPublicView === 'services' ? 'border-[#2C2C2B] text-[#2C2C2B]' : 'border-transparent text-[#8C857B] hover:text-[#2C2C2B]'}`}
                >
                  Services
                </button>
                <button 
                  onClick={() => setCurrentPublicView('shop')}
                  className={`text-[10px] uppercase tracking-[0.2em] font-bold transition-all duration-300 border-b ${currentPublicView === 'shop' ? 'border-[#2C2C2B] text-[#2C2C2B]' : 'border-transparent text-[#8C857B] hover:text-[#2C2C2B]'}`}
                >
                  Retail
                </button>
                <button 
                  onClick={() => setCurrentPublicView('events')}
                  className={`text-[10px] uppercase tracking-[0.2em] font-bold transition-all duration-300 border-b ${currentPublicView === 'events' ? 'border-[#2C2C2B] text-[#2C2C2B]' : 'border-transparent text-[#8C857B] hover:text-[#2C2C2B]'}`}
                >
                  VIP Events
                </button>
                <button 
                  onClick={() => setCurrentPublicView('portfolio')}
                  className={`text-[10px] uppercase tracking-[0.2em] font-bold transition-all duration-300 border-b ${currentPublicView === 'portfolio' ? 'border-[#2C2C2B] text-[#2C2C2B]' : 'border-transparent text-[#8C857B] hover:text-[#2C2C2B]'}`}
                >
                  Our Work
                </button>
              </div>

              <div className="flex space-x-8 items-center">
                <button 
                  onClick={() => setIsCartOpen(!isCartOpen)}
                  className="relative text-[10px] uppercase tracking-[0.2em] text-[#2C2C2B] font-bold hover:text-[#8C857B] transition-colors flex items-center"
                >
                  Cart
                  {cartItemCount > 0 && (
                    <span className="ml-2 bg-[#2C2C2B] text-[#FAF9F6] text-[8px] w-4 h-4 rounded-full flex items-center justify-center font-bold relative top-[-1px]">
                      {cartItemCount}
                    </span>
                  )}
                </button>

                {session && role === 'client' && (
                  <button 
                    onClick={() => setCurrentPublicView('account')}
                    className={`text-[10px] uppercase tracking-[0.2em] text-[#2C2C2B] font-bold hover:text-[#8C857B] transition-colors ${currentPublicView === 'account' ? 'border-b border-[#2C2C2B]' : ''}`}
                  >
                    My Account
                  </button>
                )}

                <div className="w-[1px] h-4 bg-[#EAE6E1]"></div>

                {session ? (
                  <button onClick={handleLogout} className="text-[10px] uppercase tracking-[0.2em] text-[#8C857B] font-bold hover:text-[#2C2C2B] transition-colors">Log Out</button>
                ) : (
                  <button onClick={() => setShowLoginModal(true)} className="text-[10px] uppercase tracking-[0.2em] text-[#8C857B] font-bold hover:text-[#2C2C2B] transition-colors">Log In</button>
                )}
              </div>
            </div>
          </nav>

          {/* Dynamic Content Area */}
          <div>
            {currentPublicView === 'services' ? (
              <Storefront session={session} />
            ) : currentPublicView === 'shop' ? (
              <Shop />
            ) : currentPublicView === 'events' ? (
              <SpecialEvents session={session} />
            ) : currentPublicView === 'portfolio' ? (
              <Portfolio />
            ) : (
              <ClientDashboard email={session?.user?.email} onLogout={handleLogout} />
            )}
          </div>

          <CartDrawer isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} email={session?.user?.email} />
        </div>
      )}

      {/* Sleek Authentication Modal */}
      {showLoginModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-[#2C2C2B]/80 backdrop-blur-[2px] transition-opacity" onClick={() => setShowLoginModal(false)}></div>
          <div className="relative bg-[#FAF9F6] w-full max-w-md p-12 shadow-2xl z-10 border border-[#EAE6E1]">
            <button onClick={() => setShowLoginModal(false)} className="absolute top-6 right-6 text-[#8C857B] hover:text-[#2C2C2B] transition-colors">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M6 18L18 6M6 6l12 12"></path></svg>
            </button>
            <h3 className="font-serif text-3xl mb-8 text-[#1A1A1A] tracking-tight">{isSignUp ? 'Staff Registration' : 'Staff Initialization'}</h3>
            
            <form onSubmit={handleAuth} className="space-y-8">
              <div>
                <label className="block text-[10px] tracking-widest text-[#8C857B] uppercase font-bold mb-3">Email Vector</label>
                <input required type="email" value={email} onChange={e => setEmail(e.target.value)} className="w-full bg-transparent border-b border-[#D4CFCD] focus:border-[#2C2C2B] outline-none py-2 text-[#2C2C2B] font-light transition-colors" placeholder="admin@bespoke.com" />
              </div>
              <div>
                <label className="block text-[10px] tracking-widest text-[#8C857B] uppercase font-bold mb-3">Access Key</label>
                <input required type="password" value={password} onChange={e => setPassword(e.target.value)} className="w-full bg-transparent border-b border-[#D4CFCD] focus:border-[#2C2C2B] outline-none py-2 text-[#2C2C2B] font-light transition-colors" placeholder="••••••••" />
              </div>

              {authError && <p className="text-rose-700 text-sm italic font-medium">{authError}</p>}

              <div className="pt-2">
                <button disabled={authLoading} type="submit" className="border border-[#2C2C2B] bg-[#2C2C2B] text-[#FAF9F6] px-8 py-4 text-xs tracking-[0.2em] uppercase hover:bg-transparent hover:text-[#2C2C2B] transition-all duration-500 w-full disabled:opacity-50">
                  {authLoading ? 'Authenticating...' : (isSignUp ? 'Sign Up' : 'Sign In')}
                </button>
              </div>

              <div className="text-center mt-6">
                <button type="button" onClick={() => { setIsSignUp(!isSignUp); setAuthError(''); }} className="text-xs text-[#8C857B] hover:text-[#2C2C2B] transition-colors font-medium">
                  {isSignUp ? 'Already have an account? Log In' : 'Need an account? Sign Up'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}

export default App
