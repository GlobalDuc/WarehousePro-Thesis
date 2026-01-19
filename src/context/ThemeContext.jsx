/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useState, useContext, useEffect } from 'react';
import { ConfigProvider, theme } from 'antd';
import { APP_THEME } from '../config/themeConfig';

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
    // 1. Lấy trạng thái từ LocalStorage
    const [isDarkMode, setIsDarkMode] = useState(() => {
        if (typeof window !== 'undefined') {
            return localStorage.getItem('appTheme') === 'dark';
        }
        return false;
    });

    const toggleTheme = () => {
        setIsDarkMode((prev) => {
            const newMode = !prev;
            localStorage.setItem('appTheme', newMode ? 'dark' : 'light');
            return newMode;
        });
    };

    // 2. Effect: Cập nhật CSS Variables & Class cho toàn bộ Web
    useEffect(() => {
        const root = window.document.documentElement;
        const colors = isDarkMode ? APP_THEME.colors.dark : APP_THEME.colors.light;

        if (isDarkMode) {
            root.classList.add('dark');
        } else {
            root.classList.remove('dark');
        }

        // Bơm CSS Variables (Để dùng cho Tailwind hoặc CSS thường nếu cần)
        root.style.setProperty('--color-primary', APP_THEME.colors.primary);
        root.style.setProperty('--bg-body', colors.bg);
        root.style.setProperty('--bg-card', colors.cardBg);
        root.style.setProperty('--text-primary', colors.text);
        
        // Cập nhật style Body
        document.body.style.backgroundColor = colors.bg;
        document.body.style.color = colors.text;

    }, [isDarkMode]);

    const componentTheme = {
        Input: {
            // Màu nền khi bình thường
            colorBgContainer: isDarkMode ? '#1f1f1f' : '#ffffff',

            activeBg: isDarkMode ? '#1f1f1f' : '#ffffff',
            // Màu chữ
            colorText: isDarkMode ? '#ffffff' : 'rgba(0, 0, 0, 0.88)',
            colorTextPlaceholder: isDarkMode ? 'rgba(255, 255, 255, 0.45)' : 'rgba(0, 0, 0, 0.25)',
            // Màu viền
            colorBorder: isDarkMode ? '#424242' : '#d9d9d9',
            activeBorderColor: APP_THEME.colors.primary,
        },
        Select: {
            colorBgContainer: isDarkMode ? '#1f1f1f' : '#ffffff',
            colorText: isDarkMode ? '#ffffff' : 'rgba(0, 0, 0, 0.88)',
            colorBorder: isDarkMode ? '#424242' : '#d9d9d9',
            // Màu nền của Dropdown khi sổ xuống
            colorBgElevated: isDarkMode ? '#1f1f1f' : '#ffffff',
            // Màu item khi được chọn
            optionSelectedBg: isDarkMode ? 'rgba(255, 255, 255, 0.08)' : '#e6f7ff',
            optionActiveBg: isDarkMode ? 'rgba(255, 255, 255, 0.12)' : '#f5f5f5',
        },
        Pagination: {
            itemActiveBg: isDarkMode ? '#303030' : '#ffffff',
        },
        Table: {
            colorBgContainer: isDarkMode ? '#1f1f1f' : '#ffffff',
            headerBg: isDarkMode ? '#141414' : '#fafafa',
            borderColor: isDarkMode ? '#303030' : '#f0f0f0',
            rowHoverBg: isDarkMode ? '#2a2a2a' : '#fafafa',
        },
        Modal: {
            contentBg: isDarkMode ? '#1f1f1f' : '#ffffff',
            headerBg: isDarkMode ? '#1f1f1f' : '#ffffff',
        },
        Card: {
            colorBgContainer: isDarkMode ? '#1f1f1f' : '#ffffff',
        }
    };

    return (
        <ThemeContext.Provider value={{ isDarkMode, toggleTheme, themeConfig: APP_THEME }}>
            <ConfigProvider
                theme={{
                    algorithm: isDarkMode ? theme.darkAlgorithm : theme.defaultAlgorithm,
                    token: {
                        colorPrimary: APP_THEME.colors.primary,
                        fontFamily: APP_THEME.fonts.main,
                        
                        colorBgContainer: isDarkMode ? '#1f1f1f' : '#ffffff',
                        colorText: isDarkMode ? '#ffffff' : 'rgba(0, 0, 0, 0.88)',
                        colorBorder: isDarkMode ? '#424242' : '#d9d9d9', 
                        colorBgLayout: isDarkMode ? APP_THEME.colors.dark.bg : APP_THEME.colors.light.bg,
                    },
                    components: componentTheme
                }}
            >
                {children}
            </ConfigProvider>
        </ThemeContext.Provider>
    );
};

export const useTheme = () => useContext(ThemeContext);