import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/login', name: 'Login', component: () => import('../views/Login.vue') },
    { path: '/', name: 'Home', component: () => import('../views/Home.vue') },
    { path: '/merchant/:id', name: 'MerchantDetail', component: () => import('../views/MerchantDetail.vue') },
    { path: '/cart', name: 'Cart', component: () => import('../views/Cart.vue') },
    { path: '/checkout', name: 'Checkout', component: () => import('../views/Checkout.vue') },
    { path: '/orders', name: 'OrderList', component: () => import('../views/OrderList.vue') },
    { path: '/order/:id', name: 'OrderDetail', component: () => import('../views/OrderDetail.vue') },
    { path: '/review/:orderId', name: 'Review', component: () => import('../views/Review.vue') },
    { path: '/profile', name: 'Profile', component: () => import('../views/Profile.vue') },
  ],
})

router.beforeEach((to) => {
  const token = localStorage.getItem('token')
  if (to.name !== 'Login' && !token) {
    return { name: 'Login' }
  }
})

export default router
