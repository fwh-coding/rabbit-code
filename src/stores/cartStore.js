// 封装购物车模块

import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'

const CART_KEY = 'xtx-cart'

export const useCartStore = defineStore('cart', () => {
  // 1. 定义state - cartList（初始化时从 localStorage 读取，刷新页面不丢失）
  const cartList = ref(JSON.parse(localStorage.getItem(CART_KEY) || '[]'))

  // 购物车数据一旦变化（加购/删除/改数量/勾选）就持久化
  watch(
    cartList,
    () => {
      localStorage.setItem(CART_KEY, JSON.stringify(cartList.value))
    },
    { deep: true },
  )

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
  }

  // 3. 删除购物车中的商品
  const delCart = (skuId) => {
    const index = cartList.value.findIndex((item) => item.skuId === skuId)
    if (index > -1) {
      cartList.value.splice(index, 1)
    }
  }

  // 4. 计算属性
  // 全选状态：可读可写，配合头部的全选 checkbox 使用
  const checkAll = computed({
    get: () => cartList.value.length > 0 && cartList.value.every((item) => item.selected),
    set: (value) => cartList.value.forEach((item) => (item.selected = value)),
  })
  // 商品总件数
  const allCount = computed(() => cartList.value.reduce((sum, item) => sum + item.count, 0))
  // 已选中商品件数
  const selectedCount = computed(() =>
    cartList.value.filter((item) => item.selected).reduce((sum, item) => sum + item.count, 0),
  )
  // 已选中商品合计金额
  const allPrice = computed(() =>
    cartList.value.filter((item) => item.selected).reduce((sum, item) => sum + item.count * item.price, 0),
  )

  return {
    cartList,
    addCart,
    delCart,
    checkAll,
    allCount,
    selectedCount,
    allPrice,
  }
})
