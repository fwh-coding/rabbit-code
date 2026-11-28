// 封装所有和支付相关的接口
import request from '@/utils/http'

export const getOrderAPI = (id) => {
  return request({
    url: `/member/order/${id}`,
  })
}
