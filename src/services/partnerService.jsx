import axios from 'axios';
import axiosClient from './axiosClient';
const API_URL = axiosClient.defaults.baseURL + '/Partners';

export const getPartners = async () => {
  const response = await axios.get(API_URL);
  return response.data;
};

export const createPartner = async (data) => {
  const response = await axios.post(API_URL, data);
  return response.data;
};

export const updatePartner = async (id, data) => {
  const response = await axios.put(`${API_URL}/${id}`, data);
  return response.data;
};

export const deletePartner = async (id) => {
  const response = await axios.delete(`${API_URL}/${id}`);
  return response.data;
};