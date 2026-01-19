import axios from 'axios';
import axiosClient from './axiosClient';


const API_URL = axiosClient.defaults.baseURL + '/Users';

const getAuthHeader = () => {
  const token = localStorage.getItem('token');
  return { headers: { Authorization: `Bearer ${token}` } };
};

export const getUsers = async () => {
  const response = await axios.get(API_URL, getAuthHeader());
  return response.data;
};

export const createUser = async (userData) => {
  const response = await axios.post(API_URL, userData, getAuthHeader());
  return response.data;
};

export const updateUser = async (id, userData) => {
  const response = await axios.put(`${API_URL}/${id}`, userData, getAuthHeader());
  return response.data;
};

export const deleteUser = async (id) => {
  const response = await axios.delete(`${API_URL}/${id}`, getAuthHeader());
  return response.data;
};

export const toggleUserAlert = async (id) => {
  const response = await axios.put(`${API_URL}/${id}/toggle-alert`, {}, getAuthHeader());
  return response.data;
};