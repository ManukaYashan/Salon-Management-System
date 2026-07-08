import { create } from 'zustand'

const useCartStore = create((set, get) => ({
  cart: [],
  
  addToCart: (product) => set((state) => {
    const existingItem = state.cart.find((item) => item.id === product.id)
    if (existingItem) {
      return {
        cart: state.cart.map((item) => 
          item.id === product.id 
            ? { ...item, quantity: item.quantity + 1 } 
            : item
        )
      }
    } else {
      return {
        cart: [...state.cart, { ...product, quantity: 1 }]
      }
    }
  }),
  
  removeFromCart: (productId) => set((state) => ({
    cart: state.cart.filter((item) => item.id !== productId)
  })),

  clearCart: () => set({ cart: [] }),

  // Derived getter function
  cartTotal: () => {
    const { cart } = get()
    return cart.reduce((total, item) => {
      // Ensure price defaults to 0 if null/undefined
      const price = parseFloat(item.price) || 0
      return total + (price * item.quantity)
    }, 0)
  }
}))

export default useCartStore
