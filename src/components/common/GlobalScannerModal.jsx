import React, { useState } from 'react';
import { Modal } from 'antd';
import { ScanOutlined } from '@ant-design/icons';
import BarcodeScanner from '../transaction/BarcodeScanner';

const GlobalScannerModal = ({ open, onClose, onScanSuccess }) => {
    // State này để force re-render scanner nếu cần
    const [isScanning, setIsScanning] = useState(true);

    const handleSuccess = (code) => {
        setIsScanning(false);
        onScanSuccess(code);
        // Reset lại sau một chút để sẵn sàng cho lần mở sau
        setTimeout(() => setIsScanning(true), 500);
    };

    return (
        <Modal
            title={
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <ScanOutlined style={{ color: '#1890ff' }} /> 
                    <span>Quét Mã QR / Mã Vạch</span>
                </div>
            }
            open={open}
            onCancel={onClose}
            footer={null}
            destroyOnClose
            centered
            width={500}
            zIndex={10001}
            // 🔥 QUAN TRỌNG: styles này giúp bỏ padding thừa của Antd Modal
            styles={{ 
                body: { padding: '10px 0 20px 0' }, // Chỉ để chút padding dưới đáy
                content: { borderRadius: 16, overflow: 'hidden' } // Bo góc modal
            }}
        >
            {/* Wrapper chiều cao cố định để giao diện không bị nhảy */}
            <div style={{ minHeight: '400px', display: 'flex', flexDirection: 'column' }}>
                <BarcodeScanner 
                    open={isScanning} 
                    onClose={onClose}
                    onScanSuccess={handleSuccess}
                    isEmbedded={true} 
                />
                
                <div style={{ textAlign: 'center', marginTop: -10, color: '#888', fontSize: 12 }}>
                    Di chuyển camera vào mã hoặc chọn tải ảnh
                </div>
            </div>
        </Modal>
    );
};

export default GlobalScannerModal;