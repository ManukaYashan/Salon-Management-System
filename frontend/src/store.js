import { create } from 'zustand'

export const useStore = create((set) => ({
  services: [],
  loading: true,
  error: null,
  setServices: (services) => set({ services, loading: false, error: null }),
  setError: (error) => set({ error, loading: false }),
}))
