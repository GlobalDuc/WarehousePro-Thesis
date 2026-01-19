import axios from 'axios';
import axiosClient from './axiosClient';


const API_URL = axiosClient.defaults.baseURL + '/Audit';

export const getAuditLogs = async () => {
  const response = await axios.get(API_URL);
  return response.data;
};