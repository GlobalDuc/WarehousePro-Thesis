import axiosClient from './axiosClient';

export const sendEmail = async (formData) => {
    return await axiosClient.post('/Email/send', formData, {
        headers: {
            'Content-Type': undefined 
        },
        timeout: 60000,
    });
};