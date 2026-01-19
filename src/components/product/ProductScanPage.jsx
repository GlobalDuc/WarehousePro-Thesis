/* eslint-disable no-unused-vars */
/* eslint-disable react-hooks/exhaustive-deps */
import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, Descriptions, Table, Tag, Typography, Spin, Row, Col, Statistic, Divider, Button, Empty, Alert } from 'antd';
import { 
    BarcodeOutlined, ShopOutlined, HistoryOutlined, ArrowLeftOutlined, 
    CheckCircleOutlined, SyncOutlined, DatabaseOutlined, RiseOutlined, FallOutlined 
} from '@ant-design/icons';
import { getProductBySku } from '../../services/productService';
import { getInventoryByProduct } from '../../services/warehouseService'; 
import { getTransactionsByProduct } from '../../services/transactionService'; 
import { APP_THEME } from '../../config/themeConfig';
import { useTranslation } from 'react-i18next';

const { Title, Text } = Typography;

const ProductScanPage = () => {
    const { sku } = useParams();
    const navigate = useNavigate();
    const { t } = useTranslation();
    const [loading, setLoading] = useState(true);
    const [productData, setProductData] = useState(null);
    const [inventoryData, setInventoryData] = useState([]);
    const [historyData, setHistoryData] = useState([]);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            try {
                // Gọi song song 3 API để lấy dữ liệu
                const [prod, inv, hist] = await Promise.all([
                    getProductBySku(sku),
                    getInventoryByProduct(sku),
                    getTransactionsByProduct(sku)
                ]);

                if (!prod) throw new Error("Sản phẩm không tồn tại");

                setProductData(prod);
                setInventoryData(inv || []);
                setHistoryData(hist || []);
            } catch (err) {
                setError(err.message || "Lỗi tải dữ liệu");
            } finally {
                setLoading(false);
            }
        };

        if (sku) fetchData();
    }, [sku]);

    if (loading) return <div className="h-screen flex justify-center items-center"><Spin size="large" tip="Đang truy xuất dữ liệu..." /></div>;
    
    if (error) return (
        <div className="p-6 flex flex-col items-center justify-center h-screen bg-gray-50">
            <Empty description={<span className="text-red-500 font-bold">{error}</span>} />
            <Button type="primary" onClick={() => navigate('/')} className="mt-4">Về trang chủ</Button>
        </div>
    );

    // Tính toán thống kê
    const totalImport = historyData.filter(h => h.type === 'IMPORT').reduce((acc, cur) => acc + cur.quantity, 0);
    const totalExport = historyData.filter(h => h.type === 'EXPORT').reduce((acc, cur) => acc + cur.quantity, 0);

    return (
        <div className="min-h-screen bg-gray-100 p-4 md:p-8">
            <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(-1)} className="mb-4">Quay lại</Button>

            {/* 1. HEADER INFO */}
            <Card className="shadow-md mb-6 border-t-4 border-blue-500">
                <div className="flex flex-col md:flex-row gap-6">
                    <div className="flex-shrink-0 flex justify-center items-center bg-gray-50 rounded-lg p-4 w-full md:w-48">
                        {/* Placeholder ảnh hoặc QR */}
                        <BarcodeOutlined style={{ fontSize: 64, color: '#1890ff' }} />
                    </div>
                    <div className="flex-1">
                        <Title level={3} className="!mb-2">{productData.name}</Title>
                        <Tag color="blue" className="text-lg px-3 py-1">SKU: {productData.sku}</Tag>
                        <Tag color={productData.isActive ? 'green' : 'red'}>
                            {productData.isActive ? 'Đang kinh doanh' : 'Ngừng kinh doanh'}
                        </Tag>
                        
                        <Descriptions column={{ xs: 1, sm: 2, md: 3 }} className="mt-4">
                            <Descriptions.Item label="Giá bán"><b className="text-green-600 text-lg">{APP_THEME.format.currency(productData.price)}</b></Descriptions.Item>
                            <Descriptions.Item label="Giá vốn">{APP_THEME.format.currency(productData.costPrice || 0)}</Descriptions.Item>
                            <Descriptions.Item label="Đơn vị">{productData.unit}</Descriptions.Item>
                            <Descriptions.Item label="Danh mục">{productData.categoryName || '---'}</Descriptions.Item>
                            <Descriptions.Item label="Tồn kho tổng"><b className="text-blue-600">{productData.stockQuantity}</b></Descriptions.Item>
                        </Descriptions>
                    </div>
                </div>
            </Card>

            <Row gutter={[16, 16]}>
                {/* 2. THỐNG KÊ NHANH */}
                <Col xs={24} md={8}>
                    <Card title={<><RiseOutlined /> Hoạt động gần đây</>} className="shadow-sm h-full">
                        <Row gutter={16}>
                            <Col span={12}>
                                <Statistic title="Tổng Nhập" value={totalImport} valueStyle={{ color: '#3f8600' }} prefix={<ArrowLeftOutlined rotate={-45} />} suffix={productData.unit} />
                            </Col>
                            <Col span={12}>
                                <Statistic title="Tổng Xuất" value={totalExport} valueStyle={{ color: '#cf1322' }} prefix={<ArrowLeftOutlined rotate={135} />} suffix={productData.unit} />
                            </Col>
                        </Row>
                        <Divider />
                        <div className="text-gray-500 text-xs">Dữ liệu dựa trên 50 giao dịch gần nhất</div>
                    </Card>
                </Col>

                {/* 3. VỊ TRÍ KHO (WMS) */}
                <Col xs={24} md={16}>
                    <Card title={<><DatabaseOutlined /> Phân bố tồn kho (WMS)</>} className="shadow-sm h-full">
                        {inventoryData.length > 0 ? (
                            <Table 
                                dataSource={inventoryData} 
                                pagination={false} 
                                size="small"
                                rowKey={(r) => r.locationId}
                                columns={[
                                    { title: 'Kho hàng', dataIndex: 'warehouseName', key: 'wh', render: (text) => <b>{text}</b> },
                                    { title: 'Vị trí kệ', dataIndex: 'locationCode', key: 'loc', render: (text) => <Tag color="geekblue">{text}</Tag> },
                                    { title: 'Số lượng', dataIndex: 'quantity', key: 'qty', align: 'right', render: (val) => <b className="text-blue-600">{val}</b> },
                                    { title: 'Trạng thái', key: 'status', align: 'center', render: () => <CheckCircleOutlined className="text-green-500" /> }
                                ]}
                            />
                        ) : (
                            <Empty description="Chưa có dữ liệu tồn kho chi tiết" image={Empty.PRESENTED_IMAGE_SIMPLE} />
                        )}
                    </Card>
                </Col>
            </Row>

            {/* 4. LỊCH SỬ GIAO DỊCH */}
            <Card title={<><HistoryOutlined /> Lịch sử nhập xuất chi tiết</>} className="mt-6 shadow-sm">
                <Table 
                    dataSource={historyData}
                    rowKey="id"
                    pagination={{ pageSize: 5 }}
                    columns={[
                        { title: 'Mã phiếu', dataIndex: 'transactionCode', render: (text) => <span className="font-mono">{text}</span> },
                        { title: 'Loại', dataIndex: 'type', render: (type) => <Tag color={type === 'IMPORT' ? 'success' : 'error'}>{type === 'IMPORT' ? 'NHẬP' : 'XUẤT'}</Tag> },
                        { title: 'Ngày', dataIndex: 'date', render: (date) => new Date(date).toLocaleString() },
                        { title: 'Người thực hiện', dataIndex: 'createdBy' },
                        { title: 'Số lượng', dataIndex: 'quantity', align: 'right', render: (val, r) => <span className={r.type === 'IMPORT' ? 'text-green-600' : 'text-red-500'}>{r.type === 'IMPORT' ? '+' : '-'}{val}</span> }
                    ]}
                />
            </Card>
        </div>
    );
};

export default ProductScanPage;