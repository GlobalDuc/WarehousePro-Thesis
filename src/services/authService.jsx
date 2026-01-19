import axiosClient from './axiosClient.jsx';

export const login = async (username, password) => {
  // 👇 Dùng axiosClient.post thay vì axios.post
  // Đường dẫn chỉ cần phần đuôi '/Auth/login'
  const response = await axiosClient.post('/Auth/login', { 
      username, 
      password 
  });

  if (response.data && response.data.token) {
    localStorage.setItem('token', response.data.token);
    localStorage.setItem('user', JSON.stringify(response.data));
  }
  
  return response.data;
};

export const logout = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
};

export const getCurrentUser = () => {
  const userStr = localStorage.getItem('user');
  if (!userStr) return null;
  try {
      return JSON.parse(userStr);
  } catch {
      return null;
  }
};