// 封装购物车模块

import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

const CART_KEY = 'xtx-cart'

export const useCartStore = defineStore('cart', () => {
  // 1. 定义state - cartList（初始化时从 localStorage 读取，刷新页面不丢失）
  const cartList = ref(JSON.parse(localStorage.getItem(CART_KEY) || '[]'))

  // 2. 定义action - addCart
  const addCart = (goods) => {
    // 添加购物车操作
    // 已添加过 - count 累加
    // 没有添加过 - 直接push
    // 思路：通过匹配传递过来的商品对象中的skuId能不能在cartList中找到，找到了就是添加过
    const item = cartList.value.find((item) => goods.skuId === item.skuId)
    if (item) {
      // 找到了
      item.count += goods.count
    } else {
      // 没找到
      cartList.value.push(goods)
    }
    // 持久化
    localStorage.setItem(CART_KEY, JSON.stringify(cartList.value))
  }

  // 3. 删除购物车中的商品
  const delCart = (skuId) => {
    const index = cartList.value.findIndex((item) => item.skuId === skuId)
    if (index > -1) {
      cartList.value.splice(index, 1)
    }
    // 持久化
    localStorage.setItem(CART_KEY, JSON.stringify(cartList.value))
  }

  // 4. 计算属性 - 总件数 / 总价
  const allCount = computed(() => cartList.value.reduce((sum, item) => sum + item.count, 0))
  const allPrice = computed(() => cartList.value.reduce((sum, item) => sum + item.count * item.price, 0))

  return {
    cartList,
    addCart,
    delCart,
    allCount,
    allPrice,
  }
})
