/* eslint-disable react-hooks/exhaustive-deps */
import { useEffect, useState } from 'react';
import { 
    Modal, Descriptions, Table, Tag, Typography, Spin, Row, Col, 
    Statistic, Divider, Button, Empty, Card, theme, Space 
} from 'antd';
import { 
    BarcodeOutlined, RiseOutlined, ArrowLeftOutlined, DatabaseOutlined, HistoryOutlined 
} from '@ant-design/icons';
import { getProductBySku } from '../../services/productService';
import { getInventoryByProduct } from '../../services/warehouseService';
import { getTransactionsByProduct } from '../../services/transactionService';
import { APP_THEME } from '../../config/themeConfig';
import { useTranslation } from 'react-i18next';

const { Title, Text } = Typography;

const ScannedProductDetailModal = ({ open, onClose, sku }) => {
    const { t } = useTranslation(); 
    const { token } = theme.useToken();
    
    const [loading, setLoading] = useState(true);
    const [productData, setProductData] = useState(null);
    const [inventoryData, setInventoryData] = useState([]);
    const [historyData, setHistoryData] = useState([]);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (open && sku) {
            fetchData(sku);
        }
    }, [open, sku]);

    const fetchData = async (targetSku) => {
        setLoading(true);
        setError(null);
        try {
            const [prod, inv, hist] = await Promise.all([
                getProductBySku(targetSku),
                getInventoryByProduct(targetSku),
                getTransactionsByProduct(targetSku)
            ]);

            if (!prod) throw new Error(t('product.detail_modal.not_found', 'Product information not found'));

            setProductData(prod);
            setInventoryData(inv || []);
            setHistoryData(hist || []);
        } catch (err) {
            setError(err.message || t('product.detail_modal.load_error', 'Error loading data'));
        } finally {
            setLoading(false);
        }
    };

    // Render nội dung
    const renderContent = () => {
        if (loading) return (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}>
                <Spin size="large" tip={t('common.loading_data', 'Loading data...')} />
            </div>
        );
        
        if (error) return (
            <Empty 
                description={<span style={{ color: token.colorError }}>{error}</span>} 
                image={Empty.PRESENTED_IMAGE_SIMPLE} 
            />
        );
        
        if (!productData) return null;

        const totalImport = historyData.filter(h => h.type === 'IMPORT').reduce((acc, cur) => acc + cur.quantity, 0);
        const totalExport = historyData.filter(h => h.type === 'EXPORT').reduce((acc, cur) => acc + cur.quantity, 0);

        return (
            <div style={{ padding: 4 }}>
                {/* HEADER INFO */}
                <div style={{ 
                    display: 'flex', 
                    flexWrap: 'wrap',
                    gap: 16, 
                    marginBottom: 16, 
                    padding: 16, 
                    borderRadius: token.borderRadiusLG, 
                    border: `1px solid ${token.colorBorderSecondary}`,
                    background: token.colorFillQuaternary 
                }}>
                    <div style={{ 
                        flexShrink: 0, 
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'center', 
                        background: token.colorBgContainer, 
                        padding: 8, 
                        borderRadius: token.borderRadius, 
                        width: 96, 
                        height: 96, 
                        border: `1px solid ${token.colorBorder}`
                    }}>
                        <BarcodeOutlined style={{ fontSize: 40, color: token.colorPrimary }} />
                    </div>
                    
                    <div style={{ flex: 1 }}>
                        <Title level={4} style={{ marginBottom: 4, color: token.colorText }}>
                            {productData.name}
                        </Title>
                        
                        <Space style={{ marginBottom: 8 }}>
                            <Tag color="blue" style={{ fontSize: 14, fontFamily: 'monospace' }}>
                                {productData.sku}
                            </Tag>
                        </Space>

                        <div style={{ color: token.colorTextSecondary }}>
                            <span style={{ marginRight: 16 }}>
                                {/* 🔥 Fix: Dịch Giá bán */}
                                {t('product.col.price', 'Price')}: <b style={{ color: token.colorSuccess, fontSize: 16 }}>{APP_THEME.format.currency(productData.price)}</b>
                            </span>
                            <span>
                                {/* 🔥 Fix: Dịch Đơn vị */}
                                {t('product.col.unit', 'Unit')}: <b style={{ color: token.colorText }}>{productData.unit}</b>
                            </span>
                        </div>
                    </div>
                </div>

                <Row gutter={[16, 16]}>
                    {/* CỘT THỐNG KÊ */}
                    <Col xs={24} md={8}>
                        <Card 
                            size="small" 
                            /* 🔥 Fix: Dịch Tiêu đề Thống kê */
                            title={<><RiseOutlined /> {t('dashboard.statistics', 'Statistics')}</>} 
                            style={{ height: '100%', borderColor: token.colorBorderSecondary }}
                            styles={{ body: { height: '100%' } }} 
                        >
                            <Statistic 
                                /* 🔥 Fix: Dịch Tổng tồn kho */
                                title={t('product.detail_modal.total_stock', 'Total Stock')} 
                                value={productData.stockQuantity} 
                                valueStyle={{ color: token.colorPrimary }} 
                                suffix={productData.unit} 
                            />
                            <Divider style={{ margin: '12px 0' }} />
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <Statistic 
                                    /* 🔥 Fix: Dịch Đã Nhập */
                                    title={t('common.imported', 'Imported')} 
                                    value={totalImport} 
                                    valueStyle={{ color: token.colorSuccess, fontSize: 16 }} 
                                />
                                <Statistic 
                                    /* 🔥 Fix: Dịch Đã Xuất */
                                    title={t('common.exported', 'Exported')} 
                                    value={totalExport} 
                                    valueStyle={{ color: token.colorError, fontSize: 16 }} 
                                />
                            </div>
                        </Card>
                    </Col>

                    {/* CỘT VỊ TRÍ KHO */}
                    <Col xs={24} md={16}>
                        <Card 
                            size="small" 
                            /* 🔥 Fix: Dịch Vị trí lưu kho */
                            title={<><DatabaseOutlined /> {t('product.detail_modal.locations', 'Storage Locations')}</>} 
                            style={{ height: '100%', borderColor: token.colorBorderSecondary }}
                        >
                            {inventoryData.length > 0 ? (
                                <Table 
                                    dataSource={inventoryData} 
                                    pagination={false} 
                                    size="small"
                                    scroll={{ y: 150 }}
                                    rowKey={(r) => r.locationId}
                                    columns={[
                                        { 
                                            /* 🔥 Fix: Dịch tên Kho */
                                            title: t('product.detail_modal.warehouse', 'Warehouse'), 
                                            dataIndex: 'warehouseName', 
                                            render: val => <b style={{ color: token.colorText }}>{val}</b> 
                                        },
                                        { 
                                            /* 🔥 Fix: Dịch tên Vị trí/Kệ */
                                            title: t('product.detail_modal.location', 'Location'), 
                                            dataIndex: 'locationCode', 
                                            render: val => <Tag color="geekblue">{val}</Tag> 
                                        },
                                        { 
                                            /* 🔥 Fix: Dịch Số lượng */
                                            title: t('product.detail_modal.qty', 'Qty'), 
                                            dataIndex: 'quantity', 
                                            align: 'right', 
                                            render: val => <b style={{ color: token.colorPrimary }}>{val}</b> 
                                        },
                                    ]}
                                />
                            ) : (
                                <Empty 
                                    /* 🔥 Fix: Dịch thông báo trống */
                                    description={t('product.detail_modal.no_stock', 'No stock in warehouse')} 
                                    image={Empty.PRESENTED_IMAGE_SIMPLE} 
                                />
                            )}
                        </Card>
                    </Col>
                </Row>

                {/* BẢNG LỊCH SỬ GIAO DỊCH */}
                <Card 
                    size="small" 
                    /* 🔥 Fix: Dịch Lịch sử giao dịch */
                    title={<><HistoryOutlined /> {t('product.detail_modal.history', 'Recent Transactions')}</>} 
                    style={{ marginTop: 16, borderColor: token.colorBorderSecondary }}
                >
                    <Table 
                        dataSource={historyData}
                        rowKey="id"
                        size="small"
                        pagination={{ pageSize: 5 }}
                        columns={[
                            { 
                                /* 🔥 Fix: Dịch Loại phiếu */
                                title: t('transaction.col.type', 'Type'), 
                                dataIndex: 'type', 
                                width: 100, 
                                render: type => (
                                    <Tag color={type === 'IMPORT' ? 'success' : 'error'}>
                                        {/* 🔥 Fix: Dịch NHẬP/XUẤT sang IMPORT/EXPORT */}
                                        {type === 'IMPORT' 
                                            ? t('transaction.type.import', 'IMPORT') 
                                            : t('transaction.type.export', 'EXPORT')}
                                    </Tag>
                                ) 
                            },
                            { 
                                /* 🔥 Fix: Dịch Ngày */
                                title: t('transaction.col.date', 'Date'), 
                                dataIndex: 'date', 
                                render: d => new Date(d).toLocaleDateString(APP_THEME.locale) 
                            },
                            { 
                                /* 🔥 Fix: Dịch Số lượng */
                                title: t('transaction.col.quantity', 'Qty'), 
                                dataIndex: 'quantity', 
                                align: 'right', 
                                render: (val, r) => (
                                    <span style={{ 
                                        color: r.type === 'IMPORT' ? token.colorSuccess : token.colorError,
                                        fontWeight: 'bold'
                                    }}>
                                        {r.type === 'IMPORT' ? '+' : '-'}{val}
                                    </span>
                                ) 
                            }
                        ]}
                    />
                </Card>
            </div>
        );
    };

    return (
        <Modal
            title={
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <BarcodeOutlined style={{ color: token.colorPrimary }} />
                    {/* 🔥 Fix: Dịch Tiêu đề Modal */}
                    {t('product.detail_modal.title', 'Product Scan Result')}
                </div>
            }
            open={open}
            onCancel={onClose}
            footer={[
                <Button key="close" type="primary" onClick={onClose}>
                    {/* 🔥 Fix: Dịch Nút Đóng */}
                    {t('btn.close', 'Close')}
                </Button>
            ]}
            width={800}
            zIndex={10002}
            centered
            destroyOnClose
            styles={{ mask: { backdropFilter: 'blur(3px)' } }} 
        >
            {renderContent()}
        </Modal>
    );
};

export default ScannedProductDetailModal;