// 封装所有和订单相关的接口
import request from '@/utils/http'

/**
 * 获取结算信息
 */
export const getCheckoutInfoAPI = () => {
  return request({
    url: '/member/order/pre',
  })
}

/**
 * 创建订单
 */
export const createOrderAPI = (data) => {
  return request({
    url: '/member/order',
    method: 'POST',
    data,
  })
}

/**
 * 添加收货地址
 */
export const addAddressAPI = (data) => {
  return request({
    url: '/member/address',
    method: 'POST',
    data,
  })
}

/**
 * 删除收货地址
 */
export const delAddressAPI = (id) => {
  return request({
    url: `/member/address/${id}`,
    method: 'DELETE',
  })
}

/**
 * 获取用户订单列表
 */
export const getUserOrder = (params) => {
  return request({
    url: '/member/order',
    method: 'GET',
    params,
  })
}
