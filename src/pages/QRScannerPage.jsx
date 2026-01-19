/* eslint-disable no-unused-vars */
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, message, Typography } from 'antd';
import { ArrowLeftOutlined } from '@ant-design/icons';
import GlobalScannerModal from '../components/common/GlobalScannerModal'; // Dùng lại Modal chuẩn
import ScannedProductDetailModal from '../components/product/ScannedProductDetailModal'; // Dùng lại Modal chi tiết

const { Title, Text } = Typography;

const QRScannerPage = () => {
    const navigate = useNavigate();
    
    // State quản lý 2 Modal ngay tại trang này (để hoạt động độc lập nếu cần)
    const [isScannerOpen, setIsScannerOpen] = useState(true); // Mở luôn khi vào trang
    const [scannedSku, setScannedSku] = useState(null);
    const [isDetailOpen, setIsDetailOpen] = useState(false);

    // Xử lý khi quét xong
    const handleScanSuccess = (code) => {
        console.log("Scanner Page Scanned:", code);
        setIsScannerOpen(false); // Tắt cam

        let sku = code;
        // Logic tách SKU từ URL
        if (code && code.includes('/scan/product/')) {
            try {
                const parts = code.split('/scan/product/');
                if (parts.length > 1) {
                    sku = decodeURIComponent(parts[1].split('?')[0]).trim();
                }
            } catch (e) {
                console.error("Lỗi parse URL:", e);
            }
        }

        if (sku) {
            message.success("Đã tìm thấy: " + sku);
            setScannedSku(sku);
            setIsDetailOpen(true); // Mở Modal chi tiết lên
        } else {
            message.error("Mã QR không hợp lệ");
            // Mở lại scanner sau 2s nếu lỗi
            setTimeout(() => setIsScannerOpen(true), 2000);
        }
    };

    // Khi đóng Modal chi tiết -> Quay lại trang chủ hoặc mở lại Scanner?
    // Ở đây chọn quay lại trang chủ cho gọn
    const handleCloseDetail = () => {
        setIsDetailOpen(false);
        navigate('/'); 
    };

    // Khi đóng Scanner mà chưa quét được -> Quay lại
    const handleCloseScanner = () => {
        setIsScannerOpen(false);
        navigate(-1);
    };

    return (
        <div className="h-screen bg-gray-100 flex flex-col items-center justify-center p-4">
            {/* Giao diện nền (Placeholder) */}
            <div className="text-center">
                <Title level={3}>📷 Đang mở máy quét...</Title>
                <Text type="secondary">Vui lòng cấp quyền Camera nếu được hỏi</Text>
                <br />
                <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(-1)} className="mt-4">
                    Quay lại
                </Button>
            </div>

            {/* 1. MODAL CAMERA (Tự động bật lên đè lên trang này) */}
            <GlobalScannerModal 
                open={isScannerOpen} 
                onClose={handleCloseScanner} 
                onScanSuccess={handleScanSuccess} 
            />

            {/* 2. MODAL CHI TIẾT SẢN PHẨM (Hiện sau khi quét) */}
            <ScannedProductDetailModal 
                open={isDetailOpen} 
                onClose={handleCloseDetail} 
                sku={scannedSku} 
            />
        </div>
    );
};

export default QRScannerPage;