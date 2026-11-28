<script setup>
import LayoutNav from './components/LayoutNav.vue'
import LayoutHeader from './components/LayoutHeader.vue'
import LayoutFooter from './components/LayoutFooter.vue'
import LayoutFixed from './components/LayoutFixed.vue'
//触发获取导航列表的action
import { useCategoryStore } from '@/stores/category.js';
import { useCartStore } from '@/stores/cartStore.js';
import { onMounted } from 'vue';
const categoryStore = useCategoryStore()
const cartStore = useCartStore()
onMounted(() => {
  categoryStore.getCategory()
  // 已登录时合并本地购物车并拉取服务端最新列表
  cartStore.mergeLocalCart()
})
</script>

<template>
    <LayoutFixed />
    <LayoutNav />
    <LayoutHeader />
    <RouterView />
    <LayoutFooter />
</template>