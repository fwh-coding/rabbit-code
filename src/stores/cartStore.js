// 封装购物车模块

import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { useUserStore } from '@/stores/user'
import { insertCartAPI, delCartAPI, findNewCartListAPI } from '@/apis/cart'

const CART_KEY = 'xtx-cart-v2'

export const useCartStore = defineStore('cart', () => {
  const userStore = useUserStore()
  // 是否登录（有token即视为登录）
  const isLogin = computed(() => !!userStore.userInfo.token)

  // 废弃旧版本购物车缓存：旧数据存在重复合并导致数量翻倍的问题，直接作废避免再次合并
  localStorage.removeItem('xtx-cart')

  // 1. 定义state - cartList（初始化时从 localStorage 读取，刷新页面不丢失）
  const cartList = ref(JSON.parse(localStorage.getItem(CART_KEY) || '[]'))

  // 购物车数据一旦变化（加购/删除/改数量/勾选）就持久化
  // 注意：仅未登录（游客态）时持久化，登录后以服务端为准，
  // 否则登录合并后服务端列表又被写回本地，下次合并会重复累加导致数量翻倍
  watch(
    cartList,
    () => {
      if (!isLogin.value) {
        localStorage.setItem(CART_KEY, JSON.stringify(cartList.value))
      }
    },
    { deep: true },
  )

  // 登录后：拉取最新的服务端购物车列表
  const updateNewList = async () => {
    if (!isLogin.value) return
    const res = await findNewCartListAPI()
    // 失效商品不可勾选，强制取消选中
    cartList.value = res.result.map((item) =>
      item.isEffective === false ? { ...item, selected: false } : item,
    )
  }

  // 合并购物车：登录后将本地购物车商品逐条合并到服务端，再拉取最新列表
  const mergeLocalCart = async () => {
    if (!isLogin.value) return
    // 读取本地购物车数据
    const localCart = JSON.parse(localStorage.getItem(CART_KEY) || '[]')
    // 本地有数据：逐条调用接口合并到服务端
    if (localCart.length) {
      await Promise.all(
        localCart.map((item) => insertCartAPI({ skuId: item.skuId, count: item.count })),
      )
      // 合并完成后清空本地购物车
      localStorage.removeItem(CART_KEY)
    }
    // 重新拉取服务端最新购物车列表
    await updateNewList()
  }

  // 2. 定义action - addCart（登录走接口，未登录走本地）
  const addCart = async (goods) => {
    const { skuId, count } = goods
    if (isLogin.value) {
      // 登录之后的加入购物车逻辑
      await insertCartAPI({ skuId, count })
      await updateNewList()
    } else {
      // 未登录：已添加过 - count 累加；没有添加过 - 直接push
      const item = cartList.value.find((item) => goods.skuId === item.skuId)
      if (item) {
        item.count += goods.count
      } else {
        cartList.value.push(goods)
      }
    }
  }

  // 3. 删除购物车中的商品（登录走接口，未登录走本地）
  const delCart = async (skuId) => {
    if (isLogin.value) {
      // 调用接口实现服务端购物车中的删除功能
      await delCartAPI([skuId])
      updateNewList()
    } else {
      const index = cartList.value.findIndex((item) => item.skuId === skuId)
      if (index > -1) {
        cartList.value.splice(index, 1)
      }
    }
  }

  // 4. 单选：通过skuId找到要修改的那一项，修改其selected
  const singleCheck = (skuId, selected) => {
    const item = cartList.value.find((item) => item.skuId === skuId)
    if (item) {
      item.selected = selected
    }
  }

  // 5. 全选：把每一项的selected都设置为当前全选框的状态（失效商品不参与）
  const allCheck = (selected) => {
    cartList.value.forEach((item) => {
      if (item.isEffective !== false) {
        item.selected = selected
      }
    })
  }

  // 6. 计算属性
  // 是否全选（有效商品全部选中才为true）
  const isAll = computed(() => {
    const effectiveList = cartList.value.filter((item) => item.isEffective !== false)
    return effectiveList.length > 0 && effectiveList.every((item) => item.selected)
  })
  // 商品总件数
  const allCount = computed(() => cartList.value.reduce((sum, item) => sum + item.count, 0))
  // 已选择数量
  const selectedCount = computed(() =>
    cartList.value.filter((item) => item.selected).reduce((sum, item) => sum + item.count, 0),
  )
  // 已选择商品价钱合计
  const selectedPrice = computed(() =>
    cartList.value.filter((item) => item.selected).reduce((sum, item) => sum + item.count * item.price, 0),
  )

  return {
    cartList,
    isLogin,
    updateNewList,
    mergeLocalCart,
    addCart,
    delCart,
    singleCheck,
    allCheck,
    isAll,
    allCount,
    selectedCount,
    selectedPrice,
  }
})
