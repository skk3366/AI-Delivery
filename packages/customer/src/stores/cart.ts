import { defineStore } from 'pinia'

interface CartItem {
  dishId: number
  name: string
  price: number
  quantity: number
  merchantId: number
  merchantName: string
}

export const useCartStore = defineStore('cart', {
  state: () => ({
    items: [] as CartItem[],
  }),
  getters: {
    totalPrice: (state) => state.items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    totalCount: (state) => state.items.reduce((sum, item) => sum + item.quantity, 0),
    merchantId: (state) => (state.items.length > 0 ? state.items[0].merchantId : null),
    merchantName: (state) => (state.items.length > 0 ? state.items[0].merchantName : ''),
  },
  actions: {
    addItem(dish: { id: number; name: string; price: number; merchantId: number; merchantName: string }) {
      if (this.items.length > 0 && this.items[0].merchantId !== dish.merchantId) {
        this.items = []
      }
      const existing = this.items.find((i) => i.dishId === dish.id)
      if (existing) {
        existing.quantity++
      } else {
        this.items.push({
          dishId: dish.id,
          name: dish.name,
          price: dish.price,
          quantity: 1,
          merchantId: dish.merchantId,
          merchantName: dish.merchantName,
        })
      }
    },
    removeItem(dishId: number) {
      this.items = this.items.filter((i) => i.dishId !== dishId)
    },
    updateQuantity(dishId: number, quantity: number) {
      const item = this.items.find((i) => i.dishId === dishId)
      if (item) {
        item.quantity = quantity
        if (quantity <= 0) this.removeItem(dishId)
      }
    },
    clearCart() {
      this.items = []
    },
  },
})
