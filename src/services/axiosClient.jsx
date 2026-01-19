import axios from 'axios';

const axiosClient = axios.create({
    // baseURL: 'https://192.168.2.1:7261/api', 
    baseURL: 'https://phanmemquangvinh.com/api',
    headers: {
        'Content-Type': 'application/json',
    },
    timeout: 10000
});



axiosClient.interceptors.request.use(
    (config) => {

        const token = localStorage.getItem('token'); 

        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
          
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);


export default axiosClient;