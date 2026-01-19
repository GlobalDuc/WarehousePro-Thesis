import axios from 'axios';
import axiosClient from './axiosClient';

// ⚠️ Kiểm tra lại cổng Backend (7261)
const API_URL = axiosClient.defaults.baseURL + '/Dashboard';

// 1. Lấy số liệu tổng quan (Dùng cho DashboardPage)
export const getDashboardSummary = async () => {
  const response = await axios.get(`${API_URL}/summary`);
  return response.data;
};

// 2. Lấy dữ liệu biểu đồ Area (Dùng cho DashboardPage)
// (Lúc nãy mình gọi trực tiếp axios trong component, giờ đưa vào đây cho gọn luôn)
export const getChartData = async () => {
    const response = await axios.get(`${API_URL}/chart-data`);
    return response.data;
};

// 3. Lấy Top sản phẩm bán chạy (Dùng cho ReportPage)
export const getTopSelling = async () => {
  const response = await axios.get(`${API_URL}/top-selling`);
  return response.data;
};

// 4. Lấy biểu đồ tài chính (Dùng cho ReportPage)
export const getFinanceChart = async () => {
  const response = await axios.get(`${API_URL}/finance-chart`);
  return response.data;
};