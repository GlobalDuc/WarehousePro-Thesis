/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';
import { useTranslation } from 'react-i18next';

const CurrencyContext = createContext();

export const CurrencyProvider = ({ children }) => {
    const { i18n } = useTranslation();
    const [exchangeRate, setExchangeRate] = useState(25300); 
    const [loading, setLoading] = useState(true);

    // 1. Gọi API lấy tỷ giá thực tế
    useEffect(() => {
        const fetchRate = async () => {
            try {
                const response = await axios.get('https://open.er-api.com/v6/latest/USD');
                if (response.data && response.data.rates && response.data.rates.VND) {
                    const currentRate = response.data.rates.VND;
                    setExchangeRate(currentRate);
                }
            } catch (error) {
                console.error('Lỗi lấy tỷ giá, dùng giá mặc định:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchRate();
    }, []);

    // 2. Hàm format tiền tệ (Thay thế hàm trong themeConfig cũ)
    const formatCurrency = (val) => {
        if (!val) return 0;

        if (i18n.language === 'en') {
            const usdVal = val / exchangeRate;
            return new Intl.NumberFormat('en-US', { 
                style: 'currency', 
                currency: 'USD',
                maximumFractionDigits: 2 
            }).format(usdVal);
        }

        // Mặc định là VND
        return new Intl.NumberFormat('vi-VN', { 
            style: 'currency', 
            currency: 'VND' 
        }).format(val);
    };

    return (
        <CurrencyContext.Provider value={{ formatCurrency, exchangeRate, loading }}>
            {children}
        </CurrencyContext.Provider>
    );
};

// Hook để dùng nhanh ở các trang khác
export const useCurrency = () => useContext(CurrencyContext);