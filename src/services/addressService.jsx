import axios from 'axios';

// API FOR ADDRESS DATA IN VIETNAM
const API_HOST = "https://esgoo.net/api-tinhthanh";

export const getProvinces = async () => {
  try {
    const res = await axios.get(`${API_HOST}/1/0.htm`);
    if (res.data.error === 0) {
      return res.data.data;
    }
    return [];
  } catch (error) {
    console.error("Lỗi lấy Tỉnh/Thành:", error);
    return [];
  }
};

export const getDistricts = async (provinceId) => {
  try {
    const res = await axios.get(`${API_HOST}/2/${provinceId}.htm`);
    if (res.data.error === 0) {
      return res.data.data;
    }
    return [];
  } catch (error) {
    console.error("Lỗi lấy Quận/Huyện:", error);
    return [];
  }
};

export const getWards = async (districtId) => {
  try {
    const res = await axios.get(`${API_HOST}/3/${districtId}.htm`);
    if (res.data.error === 0) {
      return res.data.data;
    }
    return [];
  } catch (error) {
    console.error("Lỗi lấy Phường/Xã:", error);
    return [];
  }
};