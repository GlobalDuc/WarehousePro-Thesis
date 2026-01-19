/* eslint-disable react-hooks/exhaustive-deps */
import React, { useEffect, useState } from 'react';
import { Modal, List, Avatar, Typography, Tag, Empty, Spin, Button, message } from 'antd';
import { EnvironmentOutlined, FileImageOutlined, CheckCircleOutlined, CloseOutlined } from '@ant-design/icons';
import { getLocationByCode, getLocationInventory } from '../../services/warehouseService';
import { APP_THEME } from '../../config/themeConfig';

const { Text, Title } = Typography;

const ScannedLocationDetailModal = ({ open, onClose, locationCode }) => {
    const [loading, setLoading] = useState(true);
    const [locationInfo, setLocationInfo] = useState(null);
    const [inventory, setInventory] = useState([]);

    useEffect(() => {
        if (open && locationCode) {
            fetchData(locationCode);
        }
    }, [open, locationCode]);

    const fetchData = async (code) => {
        setLoading(true);
        try {
            // 1. Lấy thông tin kệ
            const loc = await getLocationByCode(code); 
            if (!loc) throw new Error("Không tìm thấy kệ");
            setLocationInfo(loc);

            // 2. Lấy hàng trong kệ
            const inv = await getLocationInventory(loc.id);
            setInventory(inv);
        } catch (err) {
            message.error("Lỗi tải dữ liệu kệ: " + err.message);
            onClose(); // Đóng nếu lỗi
        } finally {
            setLoading(false);
        }
    };

    return (
        <Modal
            title={null}
            open={open}
            onCancel={onClose}
            footer={[<Button key="close" type="primary" onClick={onClose}>Đóng</Button>]}
            width={600}
            zIndex={10002}
            centered
            destroyOnClose
        >
            {loading ? (
                <div style={{ textAlign: 'center', padding: 40 }}>
                    <Spin size="large" tip="Đang kiểm tra kệ..." />
                </div>
            ) : locationInfo ? (
                <div>
                    {/* HEADER */}
                    <div style={{ textAlign: 'center', marginBottom: 20, background: '#f0f5ff', padding: 15, borderRadius: 8 }}>
                        <EnvironmentOutlined style={{ fontSize: 32, color: '#1890ff', marginBottom: 8 }} />
                        <Title level={3} style={{ margin: 0 }}>{locationInfo.code}</Title>
                        <div style={{ marginTop: 5 }}>
                            <Tag color="blue">{locationInfo.warehouseName}</Tag>
                            <Tag color={inventory.length > 0 ? 'orange' : 'green'}>
                                {inventory.length > 0 ? 'Đang chứa hàng' : 'Kệ trống'}
                            </Tag>
                        </div>
                    </div>

                    {/* DANH SÁCH HÀNG */}
                    <div style={{ marginBottom: 10, fontWeight: 'bold' }}>📦 Danh sách hàng hóa ({inventory.length}):</div>
                    
                    <div style={{ maxHeight: '400px', overflowY: 'auto', border: '1px solid #f0f0f0', borderRadius: 8 }}>
                        <List
                            itemLayout="horizontal"
                            dataSource={inventory}
                            locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Kệ này chưa có hàng" /> }}
                            renderItem={(item) => (
                                <List.Item style={{ padding: 12 }}>
                                    <List.Item.Meta
                                        avatar={<Avatar src={item.productImage} shape="square" size={48} icon={<FileImageOutlined />} />}
                                        title={<Text strong>{item.productName}</Text>}
                                        description={
                                            <div>
                                                <Tag>{item.productSku}</Tag>
                                                <span style={{ fontSize: 12, color: '#888' }}>{item.unit}</span>
                                            </div>
                                        }
                                    />
                                    <div style={{ textAlign: 'right' }}>
                                        <div style={{ fontSize: 18, fontWeight: 'bold', color: APP_THEME.colors.primary }}>
                                            {item.quantity}
                                        </div>
                                        <div style={{ fontSize: 11, color: '#999' }}>Số lượng</div>
                                    </div>
                                </List.Item>
                            )}
                        />
                    </div>
                </div>
            ) : null}
        </Modal>
    );
};

export default ScannedLocationDetailModal;