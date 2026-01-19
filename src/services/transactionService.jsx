import axios from 'axios';
import axiosClient from './axiosClient';

const API_URL = axiosClient.defaults.baseURL + '/Transactions';

// 1. Lấy danh sách giao dịch
export const getTransactions = async () => {
  const response = await axios.get(API_URL);
  return response.data;
};

// 2. Tạo giao dịch mới
export const createTransaction = async (data) => {
  const token = localStorage.getItem('token');
  const response = await axios.post(API_URL, data, {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  });
  return response.data;
};

// 3. Xuất báo cáo Excel/Zip
export const exportTransactions = async (filterData) => {
  const token = localStorage.getItem('token');
  
  const response = await axios.post(`${API_URL}/export`, filterData, {
    responseType: 'blob', 
    headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
    }
  });
  
  // Logic đặt tên file
  const isZip = filterData.format === 'ZIP'; 
  const extension = isZip ? 'zip' : 'xlsx';
  const prefix = isZip ? 'ChungTu_Gop' : 'BaoCao_TongHop';
  const fileName = `${prefix}_${new Date().getTime()}.${extension}`;

  // Tải về
  const url = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', fileName);
  document.body.appendChild(link);
  link.click();
  link.remove();
};

// 4. Cập nhật trạng thái đơn hàng (Mới thêm)
export const updateTransactionStatus = async (id, status) => {
  const token = localStorage.getItem('token'); // 👇 Lấy Token
  
  const response = await axios.put(`${API_URL}/${id}/status`, JSON.stringify(status), {
    headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
    }
  });
  return response.data;
};

// 5. In hóa đơn PDF (Nếu cần dùng)
export const printTransaction = async (id) => {
    const response = await axios.get(`${API_URL}/${id}/pdf`, { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
    window.open(url, '_blank');
};

export const getTransactionsByProduct = async (sku) => {
    const response = await axiosClient.get(`/Transactions/product/${sku}`);
    return response.data;
};


export const getTransactionsByPartner = async (partnerId) => {
    const response = await axiosClient.get(`/Transactions/partner/${partnerId}`);
    return response.data; 
};