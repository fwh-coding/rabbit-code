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
  // 已登录时仅刷新服务端购物车列表（本地购物车的合并只在登录时执行，避免重复累加）
  cartStore.updateNewList()
})
</script>

<template>
    <LayoutFixed />
    <LayoutNav />
    <LayoutHeader />
    <RouterView />
    <LayoutFooter />
</template>