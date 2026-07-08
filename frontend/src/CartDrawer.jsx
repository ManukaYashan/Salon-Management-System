import { useState } from 'react'
import useCartStore from './store/useCartStore'

export default function CartDrawer({ isOpen, onClose, email }) {
  const cart = useCartStore((state) => state.cart)
  const removeFromCart = useCartStore((state) => state.removeFromCart)
  const clearCart = useCartStore((state) => state.clearCart)
  const cartTotal = useCartStore((state) => state.cartTotal())

  const [checkoutEmail, setCheckoutEmail] = useState('')
  const [checkoutStatus, setCheckoutStatus] = useState('idle') 
  const [errorMessage, setErrorMessage] = useState('')

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (cart.length === 0) return;

    setCheckoutStatus('loading');
    setErrorMessage('');

    try {
      const resp = await fetch('http://localhost:3000/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-salon-id': 'ea87a95a-484a-46df-a419-e12d951f58a0' },
        body: JSON.stringify({
          customer_email: email || checkoutEmail,
          total_amount: cartTotal,
          items: cart
        })
      });

      if (!resp.ok) {
        const errorData = await resp.json();
        throw new Error(errorData.error || 'Failed to process checkout');
      }

      setCheckoutStatus('success');
      clearCart();

      setTimeout(() => {
        onClose();
        setTimeout(() => {
           setCheckoutStatus('idle');
           setCheckoutEmail('');
        }, 500); 
      }, 3000);

    } catch(err) {
      setErrorMessage(err.message);
      setCheckoutStatus('error');
    }
  }

  // Stop background scrolling when drawer is open
  if (isOpen) {
    if (typeof window !== 'undefined') document.body.style.overflow = 'hidden'
  } else {
    if (typeof window !== 'undefined') document.body.style.overflow = 'auto'
  }

  return (
    <>
      {/* Backdrop overlay */}
      <div 
        className={`fixed inset-0 bg-[#2C2C2B]/80 backdrop-blur-sm z-50 transition-opacity duration-500 ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`} 
        onClick={onClose}
      />

      {/* Right Drawer Box */}
      <div 
        className={`fixed inset-y-0 right-0 z-50 w-full max-w-md bg-[#FAF9F6] shadow-2xl flex flex-col transform transition-transform duration-500 ease-[cubic-bezier(0.25,1,0.5,1)] ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}
      >
        {/* Header */}
        <div className="px-10 py-10 border-b border-[#EAE6E1] flex justify-between items-center">
          <h2 className="font-serif text-3xl text-[#1A1A1A] tracking-tight">Your Selection</h2>
          <button onClick={onClose} className="text-[#8C857B] hover:text-[#2C2C2B] transition-colors p-2 -mr-2">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M6 18L18 6M6 6l12 12"></path></svg>
          </button>
        </div>

        {/* Cart Items Area */}
        <div className="flex-1 overflow-y-auto px-10 py-8 space-y-10">
          {checkoutStatus === 'success' ? (
            <div className="h-full flex flex-col items-center justify-center text-center animate-fade-in">
              <div className="w-20 h-20 bg-[#EAE6E1] rounded-full flex items-center justify-center mb-6 text-[#2C2C2B]">
                <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M5 13l4 4L19 7"></path></svg>
              </div>
              <h3 className="font-serif text-4xl mb-4 text-[#1A1A1A]">Order Confirmed!</h3>
              <p className="text-[#8C857B] text-sm leading-relaxed">Thank you. Your receipt has been sent to <br/><span className="text-[#2C2C2B] font-medium">{email || checkoutEmail}</span></p>
            </div>
          ) : cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-[#8C857B]">
              <svg className="w-12 h-12 mb-6 text-[#EAE6E1]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"></path></svg>
              <p className="font-serif italic text-2xl text-center">Your collection is empty.</p>
              <button onClick={onClose} className="mt-8 border-b border-[#2C2C2B] text-[10px] uppercase tracking-[0.2em] font-bold text-[#2C2C2B] pb-1 hover:text-[#8C857B] hover:border-[#8C857B] transition-colors">Continue Curating</button>
            </div>
          ) : (
            cart.map((item) => (
              <div key={item.id} className="flex space-x-6 items-center group">
                <div className="w-24 h-28 bg-[#EAE6E1] overflow-hidden flex-shrink-0 relative flex items-center justify-center">
                  <span className="text-[#8C857B] tracking-widest text-[8px] uppercase font-bold absolute z-10">Item</span>
                  {item.image_url && (
                    <img src={item.image_url} alt={item.name} className="w-full h-full object-cover mix-blend-multiply absolute inset-0 z-20 group-hover:scale-105 transition-transform duration-700" />
                  )}
                </div>
                <div className="flex-1">
                  <h4 className="font-serif text-xl text-[#1A1A1A] mb-1">{item.name}</h4>
                  <p className="text-[9px] tracking-[0.2em] text-[#8C857B] uppercase font-bold mb-3">QTY: {item.quantity}</p>
                  <p className="font-serif text-xl">${parseFloat(item.price || 0).toLocaleString()}</p>
                </div>
                <button 
                  onClick={() => removeFromCart(item.id)}
                  className="text-[9px] uppercase tracking-widest text-[#8C857B] hover:text-rose-700 transition-colors border-b border-transparent hover:border-rose-700 pb-0.5 ml-2"
                >
                  Remove
                </button>
              </div>
            ))
          )}
        </div>

        {/* Footer Area */}
        {cart.length > 0 && checkoutStatus !== 'success' && (
          <div className="px-10 border-t border-[#EAE6E1] pt-8 pb-10 bg-[#FAF9F6] shadow-[0_-10px_40px_rgba(0,0,0,0.03)]">
            <div className="flex justify-between items-end mb-6">
              <span className="text-[10px] uppercase tracking-[0.2em] font-bold text-[#8C857B]">Subtotal</span>
              <span className="font-serif text-4xl text-[#1A1A1A]">${cartTotal.toLocaleString()}</span>
            </div>
            
            <form onSubmit={handleCheckout} className="flex flex-col">
              {!email && (
                <div className="mb-5">
                   <input 
                     required
                     type="email" 
                     value={checkoutEmail}
                     onChange={(e) => setCheckoutEmail(e.target.value)}
                     className="w-full bg-transparent border-b border-[#D4CFCD] focus:border-[#2C2C2B] outline-none py-2 text-[#2C2C2B] font-light text-sm transition-colors" 
                     placeholder="Receipt Email Address" 
                     disabled={checkoutStatus === 'loading'}
                   />
                </div>
              )}

              {checkoutStatus === 'error' && (
                <p className="text-rose-700 text-xs italic font-medium mb-4">{errorMessage}</p>
              )}

              <button 
                type="submit" 
                disabled={checkoutStatus === 'loading'}
                className="border border-[#2C2C2B] bg-[#2C2C2B] text-[#FAF9F6] px-8 py-5 text-xs tracking-[0.2em] uppercase hover:bg-transparent hover:text-[#2C2C2B] transition-all duration-500 w-full font-bold shadow-lg hover:shadow-none disabled:opacity-50"
              >
                {checkoutStatus === 'loading' ? 'Processing...' : 'Secure Checkout'}
              </button>
            </form>
          </div>
        )}
      </div>
    </>
  )
}
