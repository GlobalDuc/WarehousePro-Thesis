import axios from 'axios';
import axiosClient from './axiosClient';

const API_URL = axiosClient.defaults.baseURL + '/Products'; 

const getAuthHeader = () => {
  const token = localStorage.getItem('token');
  return { headers: { Authorization: `Bearer ${token}` } };
};


// 1. Lấy danh sách (Có phân trang & tìm kiếm)
// params = { page: 1, size: 10, search: 'abc' }
export const getProducts = async (params) => {
  const response = await axios.get(API_URL, { 
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      params: params // Axios tự chuyển thành ?page=1&size=10...
  });
  return response.data;
};

// 2. Lấy chi tiết theo ID
export const getProductById = async (id) => {
  const response = await axios.get(`${API_URL}/${id}`);
  return response.data;
};

// 3. Tìm theo SKU (Dùng cho máy quét)
export const getProductBySku = async (sku) => {
  const response = await axios.get(`${API_URL}/sku/${sku}`);
  return response.data;
};

// 4. Tạo mới
export const createProduct = async (data) => {
  const response = await axios.post(API_URL, data, getAuthHeader());
  return response.data;
};

// 5. Cập nhật
export const updateProduct = async (id, data) => {
  const response = await axios.put(`${API_URL}/${id}`, data, getAuthHeader());
  return response.data;
};

// 6. Xóa
export const deleteProduct = async (id) => {
  const response = await axios.delete(`${API_URL}/${id}`, getAuthHeader());
  return response.data;
};

// 7. IMPORT EXCEL (Hàm bạn đang thiếu)
export const importProducts = async (file) => {
  const formData = new FormData();
  formData.append('file', file);

  const token = localStorage.getItem('token');

  const response = await axios.post(`${API_URL}/import`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
      'Authorization': `Bearer ${token}` 
    },
  });
  return response.data;
};

export const uploadProductImage = async (file) => {
  const formData = new FormData();
  formData.append('file', file);

  const token = localStorage.getItem('token');
  const response = await axios.post(`${API_URL}/upload-image`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
      'Authorization': `Bearer ${token}`
    },
  });
  return response.data.url;
};


// services/warehouseService.js
export const getInventoryByProduct = async (sku) => {
    return axiosClient.get(`/inventories/product/${sku}`);
};

// services/transactionService.js
export const getTransactionsByProduct = async (sku) => {
    return axiosClient.get(`/transactions/product/${sku}`);
};