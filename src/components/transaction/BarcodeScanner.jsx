/* eslint-disable no-empty */
/* eslint-disable no-unused-vars */
/* eslint-disable react-hooks/exhaustive-deps */
import React, { useEffect, useRef } from 'react';
import { Html5QrcodeScanner, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { Button } from 'antd';
import { CloseOutlined } from '@ant-design/icons';

const BarcodeScanner = ({ open, onClose, onScanSuccess, isEmbedded = false }) => {
    const scannerRef = useRef(null);

    useEffect(() => {
        let scanner = null;

        if (open) {
    
            const timeoutId = setTimeout(() => {
                if (scannerRef.current) {
                    try { scannerRef.current.clear(); } catch (e) {}
                }

                scanner = new Html5QrcodeScanner(
                    "reader", 
                    { 
                        fps: 10, 
                        qrbox: { width: 250, height: 250 },
                        aspectRatio: 1.0,
                        showTorchButtonIfSupported: true,
                        rememberLastUsedCamera: true,
                        formatsToSupport: [ 
                            Html5QrcodeSupportedFormats.QR_CODE,
                            Html5QrcodeSupportedFormats.CODE_128,
                            Html5QrcodeSupportedFormats.EAN_13 
                        ]
                    },
                    /* verbose= */ false 
                );

                scannerRef.current = scanner;

                // Render Scanner
                scanner.render(
                    (decodedText) => {
                        scanner.clear().catch(() => {});
                        scannerRef.current = null;

                        if (onScanSuccess) {
                            onScanSuccess(decodedText);
                        }
                    }, 
                    (errorMessage) => {
                    }
                );

            }, 100);

            return () => clearTimeout(timeoutId);
        } else {
            if (scannerRef.current) {
                scannerRef.current.clear().catch(() => {});
                scannerRef.current = null;
            }
        }
    }, [open]);

    if (!open) return null;

    return (
        <div style={{ 
            position: isEmbedded ? 'relative' : 'fixed', 
            inset: isEmbedded ? 'auto' : 0,
            zIndex: isEmbedded ? 1 : 99999,
            background: isEmbedded ? 'transparent' : 'rgba(0,0,0,0.8)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20
        }}>
            <div style={{ 
                background: '#fff', 
                padding: '20px', 
                borderRadius: '12px', 
                width: '100%', 
                maxWidth: '500px', 
                position: 'relative',
                boxShadow: '0 4px 12px rgba(0,0,0,0.2)'
            }}>
                {!isEmbedded && (
                    <Button 
                        type="text"
                        icon={<CloseOutlined />} 
                        onClick={onClose} 
                        style={{ position: 'absolute', right: 5, top: 5, zIndex: 10 }} 
                    />
                )}

                <h3 style={{ textAlign: 'center', marginBottom: 15, fontWeight: 'bold', color: '#333' }}>
                    Quét Mã QR / Mã Vạch
                </h3>
                
                <div id="reader" style={{ width: '100%', minHeight: '300px' }}></div>

                <p style={{ textAlign: 'center', color: '#666', marginTop: 15, fontSize: '13px' }}>
                    Di chuyển camera vào mã hoặc chọn <b>"Scan an Image File"</b> để tải ảnh lên.
                </p>
            </div>
            

            <style>{`
                #reader__dashboard_section_csr button {
                    margin-top: 10px;
                    padding: 6px 12px;
                    border: 1px solid #d9d9d9;
                    border-radius: 4px;
                    background: #fff;
                    cursor: pointer;
                }
                #reader__dashboard_section_swaplink {
                    text-decoration: none;
                    color: #1890ff;
                    font-weight: 500;
                    margin-top: 10px;
                    display: inline-block;
                }
                #reader video {
                    border-radius: 8px;
                    object-fit: cover;
                }
            `}</style>
        </div>
    );
};

export default BarcodeScanner;