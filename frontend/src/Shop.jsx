import { useEffect, useState } from 'react'
import useCartStore from './store/useCartStore'

export default function Shop() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  
  const addToCart = useCartStore((state) => state.addToCart)
  const cart = useCartStore((state) => state.cart)
  const [toastMessage, setToastMessage] = useState(null)

  useEffect(() => {
    fetch('http://localhost:3000/api/products', { headers: { 'Content-Type': 'application/json', 'x-salon-id': 'ea87a95a-484a-46df-a419-e12d951f58a0' } })
      .then(res => {
        if (!res.ok) throw new Error('Failed to fetch products')
        return res.json()
      })
      .then(data => {
        if (data.error) throw new Error(data.error)
        setProducts(Array.isArray(data) ? data : [])
        setLoading(false)
      })
      .catch(err => {
        setError(err.message)
        setLoading(false)
      })
  }, [])

  const handleAddToCart = (product) => {
    const existingItem = cart.find(item => item.id === product.id);
    const currentQuantity = existingItem ? existingItem.quantity : 0;
    
    if (currentQuantity + 1 > product.stock_quantity) {
      setToastMessage(`Maximum stock reached for ${product.name}.`);
      setTimeout(() => setToastMessage(null), 3000);
      return;
    }

    addToCart(product)
    setToastMessage(`Added ${product.name} to Collection.`)
    setTimeout(() => setToastMessage(null), 3000)
  }

  return (
    <div className="bg-[#FAF9F6] text-[#2C2C2B] font-sans selection:bg-[#D4CFCD] selection:text-[#2C2C2B]">
      
      {/* Hero Header */}
      <header className="pt-16 pb-24 px-6 text-center">
        <p className="tracking-[0.25em] text-xs uppercase mb-6 text-[#8C857B] font-semibold">The Collection</p>
        <h1 className="text-5xl md:text-8xl font-serif font-light tracking-tight mb-8">Retail Shop</h1>
        <div className="w-16 h-[1px] bg-[#8C857B] mx-auto"></div>
      </header>

      {/* Main Grid */}
      <main className="max-w-7xl mx-auto px-6 pb-40">
        
        {loading && (
          <div className="flex justify-center items-center py-24">
            <div className="flex flex-col items-center">
              <div className="w-8 h-8 border-b border-[#2C2C2B] rounded-full animate-spin mb-6"></div>
              <p className="text-[#8C857B] font-serif italic text-xl">Curating the collection...</p>
            </div>
          </div>
        )}

        {error && (
          <div className="text-center py-24">
            <div className="border border-rose-200 bg-rose-50 max-w-xl mx-auto p-8 shadow-sm">
              <h3 className="font-serif text-2xl text-rose-900 mb-2">Unable to Load Products</h3>
              <p className="text-rose-700 font-light text-sm">{error}</p>
            </div>
          </div>
        )}

        {!loading && !error && products.length === 0 && (
          <div className="text-center py-24">
            <p className="text-[#8C857B] font-serif italic text-2xl">Our shelves are currently empty. Check back soon.</p>
          </div>
        )}

        {!loading && !error && products.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-16">
            {products.map(product => {
              const currentCartQuantity = cart.find(item => item.id === product.id)?.quantity || 0;
              const isMaxStockReached = currentCartQuantity >= product.stock_quantity;
              const isOutOfStock = product.stock_quantity <= 0;
              const disableAdd = isOutOfStock || isMaxStockReached;

              return (
              <div key={product.id} className={`group flex flex-col h-full bg-[#FAF9F6] transition-opacity duration-300 ${isOutOfStock ? 'opacity-60' : ''}`}>
                {/* Image Placeholder */}
                <div className="w-full aspect-[4/5] bg-[#EAE6E1] mb-8 overflow-hidden relative flex items-center justify-center border border-transparent group-hover:border-[#D4CFCD] transition-colors duration-500">
                  <span className="text-[#8C857B] tracking-widest text-[10px] uppercase font-bold absolute z-10">Viewing Item</span>
                  {product.image_url ? (
                    <img src={product.image_url} alt={product.name} className="w-full h-full object-cover mix-blend-multiply opacity-0 group-hover:opacity-100 group-hover:scale-105 transition-all duration-700 absolute inset-0 z-20" />
                  ) : (
                    <div className="absolute inset-0 bg-gradient-to-t from-[#D4CFCD]/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700 z-20"></div>
                  )}
                </div>
                
                {/* Content */}
                <div className="flex-1 flex flex-col items-center text-center">
                  <span className="text-[10px] text-[#8C857B] uppercase tracking-[0.2em] font-bold mb-3">{product.category || 'Lifestyle'}</span>
                  <h3 className="font-serif text-3xl mb-4 text-[#1A1A1A] group-hover:text-[#8C857B] transition-colors">{product.name}</h3>
                  <div className="mt-auto flex flex-col items-center w-full pt-4">
                    <span className="font-serif text-xl mb-3">${product.price || '0'}</span>
                    
                    {isOutOfStock ? (
                      <span className="text-rose-500 font-bold tracking-[0.2em] uppercase text-[10px] mb-5">Out of Stock</span>
                    ) : product.stock_quantity <= 5 ? (
                      <span className="text-orange-600 font-bold tracking-widest uppercase text-[10px] mb-5">Only {product.stock_quantity} left in stock!</span>
                    ) : (
                      <span className="text-[#8C857B] font-bold tracking-widest uppercase text-[10px] mb-5">{product.stock_quantity} in stock</span>
                    )}

                    <button 
                      onClick={() => handleAddToCart(product)}
                      disabled={disableAdd}
                      className="border border-[#2C2C2B] text-[#2C2C2B] px-8 py-3.5 text-[10px] font-bold tracking-[0.2em] uppercase transition-all duration-500 w-full hover:bg-[#2C2C2B] hover:text-[#FAF9F6] disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-[#2C2C2B] disabled:cursor-not-allowed"
                    >
                      {isOutOfStock ? 'Unavailable' : isMaxStockReached ? 'Max Stock Reached' : 'Add to Cart'}
                    </button>
                  </div>
                </div>
              </div>
            )})}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-[#EAE6E1] py-12 text-center">
         <p className="text-[#8C857B] text-xs tracking-[0.2em] uppercase">© 2024 Bespoke Haircare</p>
      </footer>

      {/* Elegant Action Toast */}
      <div className={`fixed bottom-8 right-8 z-50 transition-all duration-500 transform ${toastMessage ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0 pointer-events-none'}`}>
        <div className="bg-[#1A1A1A] text-[#FAF9F6] px-6 py-4 shadow-xl flex items-center space-x-3">
          <svg className="w-4 h-4 text-[#8C857B]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M5 13l4 4L19 7"></path></svg>
          <span className="text-[10px] uppercase tracking-[0.15em]">{toastMessage}</span>
        </div>
      </div>
    </div>
  )
}
