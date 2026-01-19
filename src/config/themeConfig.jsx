// 1. BẢNG MÀU GỐC (Palette) - Đã đổi sang tông Modern Indigo & Slate
const PALETTE = {
    brand: '#6366f1',       // Indigo (Hiện đại, thay cho xanh #1890ff cũ)
    success: '#10b981',     // Emerald (Xanh lá dịu mắt)
    warning: '#f59e0b',     // Amber
    error: '#ef4444',       // Red tươi
    
    // Màu trung tính (Sáng - Slate tone)
    white: '#ffffff',
    gray50: '#f8fafc',      // Slate-50
    gray100: '#f1f5f9',     // Slate-100
    gray200: '#e2e8f0',     // Slate-200
    grayText: '#64748b',    // Slate-500

    // Màu trung tính (Tối - Slate tone)
    darkBg: '#0f172a',      // Slate-900 (Sâu hơn, xịn hơn đen thuần)
    darkCard: '#1e293b',    // Slate-800
    darkBorder: '#334155',  // Slate-700
    darkText: '#f1f5f9',    // Slate-100
};

// 2. CẤU HÌNH CHO APP
export const APP_THEME = {
    colors: {
        primary: PALETTE.brand,
        success: PALETTE.success,
        warning: PALETTE.warning,
        error: PALETTE.error,
        
        // Cấu hình Light Mode (Dùng cho custom components)
        light: {
            bg: PALETTE.gray50,    
            cardBg: PALETTE.white,
            text: '#1e293b',        // Slate-800
            subText: PALETTE.grayText,
            border: PALETTE.gray200,
        },

        // Cấu hình Dark Mode (Dùng cho custom components)
        dark: {
            bg: PALETTE.darkBg,     
            cardBg: PALETTE.darkCard,
            text: PALETTE.darkText,
            subText: '#94a3b8',     // Slate-400
            border: PALETTE.darkBorder,
        }
    },
    
    // 3. FONT CHỮ
    fonts: {
        main: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        code: "'Fira Code', monospace",
    },
    
    // 4. FORMATTERS
    format: {
        currency: (val) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val),
        compactNumber: (num) => {
            if (num >= 1000000000) return (num / 1000000000).toFixed(1).replace(/\.0$/, '') + ' Tỷ';
            if (num >= 1000000) return (num / 1000000).toFixed(1).replace(/\.0$/, '') + ' Tr';
            return new Intl.NumberFormat('en', { notation: "compact" }).format(num);
        },
        date: 'DD/MM/YYYY',
        dateTime: 'DD/MM/YYYY HH:mm',
    },

    // 5. CẤU HÌNH ANT DESIGN (Override giao diện mặc định)
    antdTheme: {
        token: {
            colorPrimary: PALETTE.brand,
            colorSuccess: PALETTE.success,
            colorWarning: PALETTE.warning,
            colorError: PALETTE.error,
            
            borderRadius: 8,        // Bo góc mềm mại (Chuẩn modern UI)
            fontFamily: "'Inter', sans-serif",
            fontSize: 14,
            
            // Màu chữ đậm đà hơn mặc định
            colorTextHeading: '#1e293b', 
            
            // Shadow tinh tế
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)', 
        },
        components: {
            Button: {
                controlHeight: 40,      // Nút cao hơn, dễ bấm
                fontWeight: 500,        // Chữ đậm hơn
                borderRadius: 8,
                algorithm: true,        // Tự động tính toán màu hover
            },
            Card: {
                headerFontSize: 16,
                headerFontWeight: 600,
                borderRadiusLG: 12,     // Card bo tròn nhiều hơn
            },
            Table: {
                headerBg: 'transparent',       // Header trong suốt (Style SaaS)
                headerColor: '#64748b',        // Chữ header màu xám nhạt
                headerSplitColor: 'transparent', // Bỏ gạch dọc ngăn cách
                rowHoverBg: '#f8fafc',         // Màu hover hàng siêu nhẹ
            },
            Input: {
                controlHeight: 40,      // Input cao bằng nút
                activeBorderColor: PALETTE.brand,
            },
            Select: {
                controlHeight: 40,
            },
            Modal: {
                titleFontSize: 18,
                borderRadiusLG: 16,     // Modal bo tròn mạnh
                headerBg: 'transparent'
            },
            Tag: {
                borderRadius: 4,
                fontWeight: 600,        // Tag chữ đậm
            }
        },
    }
};