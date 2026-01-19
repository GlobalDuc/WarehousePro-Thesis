import axios from 'axios';
import axiosClient from './axiosClient';

const API_URL = axiosClient.defaults.baseURL + '/Inventories';

export const getInventoryReport = async (params) => {
  // params: { warehouseId, keyword, page, size }
  const response = await axios.get(API_URL, { params });
  return response.data;
};