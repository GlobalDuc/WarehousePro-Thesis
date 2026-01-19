/* eslint-disable no-unused-vars */
/* eslint-disable react-hooks/exhaustive-deps */
import { useEffect, useState, useMemo } from 'react';
import { 
    Card, Table, Input, Select, Button, Tag, Avatar, Typography, Row, Col, 
    Tooltip, message, Modal, Statistic, Descriptions, List, Space 
} from 'antd';
import { 
    SearchOutlined, ReloadOutlined, EnvironmentOutlined, HomeOutlined, 
    FileExcelOutlined, AppstoreOutlined, PictureOutlined, EyeOutlined,
    WarningOutlined, DatabaseOutlined, ShopOutlined
} from '@ant-design/icons';
import { getInventoryReport } from '../services/inventoryService';
import { getWarehouses } from '../services/warehouseService';
import { APP_THEME } from '../config/themeConfig';
import { useTranslation } from 'react-i18next';
import { useExcelExport } from '../hooks/useExcelExport';
// Import Modal Mới
import GeneralExportModal from '../components/common/GeneralExportModal';

const { Title } = Typography;
const { Option } = Select;

const InventoryReportPage = () => {
    const { t } = useTranslation(); 
    const [loading, setLoading] = useState(false);
    
    const [rawData, setRawData] = useState([]); 
    const [groupedData, setGroupedData] = useState([]);
    
    const [warehouses, setWarehouses] = useState([]);
    
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isExportModalOpen, setIsExportModalOpen] = useState(false); // <--- State mới
    const [selectedProduct, setSelectedProduct] = useState(null);

    const [selectedRowKeys, setSelectedRowKeys] = useState([]);
    const [selectedRows, setSelectedRows] = useState([]);

    const { exportToExcel } = useExcelExport();

    const [filters, setFilters] = useState({ page: 1, size: 500, keyword: '', warehouseId: null });
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => { getWarehouses().then(setWarehouses); }, []);
    useEffect(() => {
        const t = setTimeout(() => setFilters(prev => ({ ...prev, keyword: searchTerm, page: 1 })), 500);
        return () => clearTimeout(t);
    }, [searchTerm]);
    useEffect(() => { loadData(); }, [filters]);

    const loadData = async () => {
        setLoading(true);
        try {
            const res = await getInventoryReport(filters);
            setRawData(res.data);
            const grouped = Object.values(res.data.reduce((acc, item) => {
                if (!acc[item.productSKU]) {
                    acc[item.productSKU] = { ...item, totalQuantity: 0, locationsCount: 0, details: [] };
                }
                acc[item.productSKU].totalQuantity += item.quantity;
                acc[item.productSKU].locationsCount += 1;
                acc[item.productSKU].details.push({
                    warehouseName: item.warehouseName,
                    locationCode: item.locationCode,
                    zone: item.zone,
                    quantity: item.quantity
                });
                return acc;
            }, {}));
            setGroupedData(grouped);
        } catch { message.error(t('inventory_report.msg.load_error')); } 
        finally { setLoading(false); }
    };

    const stats = useMemo(() => ({
        totalProducts: groupedData.length,
        totalItems: groupedData.reduce((sum, p) => sum + p.totalQuantity, 0),
        lowStock: groupedData.filter(p => p.totalQuantity < 10).length,
        warehousesCount: warehouses.length
    }), [groupedData, warehouses]);

    // --- LOGIC EXPORT MỚI ---
    const exportColumns = [
        { title: 'No.', formatter: (_, index) => index + 1 },
        { title: 'SKU', dataIndex: 'productSKU' },
        { title: 'Product Name', dataIndex: 'productName' },
        { title: 'Unit', dataIndex: 'unit' },
        { title: 'Total Stock', dataIndex: 'totalQuantity' },
        { title: 'Locations', dataIndex: 'locationsCount' },
        { title: 'Details', formatter: (r) => r.details.map(d => `${d.warehouseName}: ${d.quantity}`).join('; ') }
    ];

    const handleExportProcess = async (type) => {
        let data = [];
        let name = '';
        if (type === 'selected') {
            if (selectedRows.length === 0) { message.warning('Please select items!'); return; }
            data = selectedRows;
            name = 'Selected';
        } else {
            // Inventory Report load 500 items nên có thể coi là load All luôn
            // Nếu muốn chuẩn, chỗ này nên gọi API getInventoryReport với pageSize cực lớn
            data = groupedData;
            name = 'All';
        }

        exportToExcel({
            data: data,
            columns: exportColumns,
            fileName: `Inventory_Report_${name}_${new Date().getTime()}.xlsx`,
            sheetName: 'Inventory Data'
        });
        
        setIsExportModalOpen(false);
        if (type === 'selected') { setSelectedRowKeys([]); setSelectedRows([]); }
    };

    const rowSelection = {
        selectedRowKeys,
        onChange: (keys, rows) => { setSelectedRowKeys(keys); setSelectedRows(rows); },
        preserveSelectedRowKeys: true 
    };

    const columns = [
        { title: t('inventory_report.col.product_name'), dataIndex: 'productName', width: 300, render: (_, r) => <div className="flex items-center gap-3"><Avatar shape="square" size={56} src={r.productImage} icon={<PictureOutlined />} /><div><div className="font-bold">{r.productName}</div><Tag color="cyan">{r.productSKU}</Tag></div></div> },
        { title: t('inventory_report.col.unit'), dataIndex: 'unit', align: 'center', width: 100, render: (t) => <Tag>{t}</Tag> },
        { title: t('inventory_report.col.distribution'), align: 'center', width: 150, render: (_, r) => <Tooltip title={`${r.locationsCount} locations`}><Tag color="geekblue" icon={<EnvironmentOutlined />}>{r.locationsCount} Locs</Tag></Tooltip> },
        { title: t('inventory_report.col.quantity'), dataIndex: 'totalQuantity', align: 'right', width: 150, sorter: (a, b) => a.totalQuantity - b.totalQuantity, render: (q) => <div className="flex flex-col items-end"><b className={`text-xl ${q <= 10 ? 'text-red-500' : 'text-green-600'}`}>{APP_THEME.format.compactNumber(q)}</b>{q <= 10 && <span className="text-xs text-red-400 flex items-center gap-1"><WarningOutlined /> Low</span>}</div> },
        { title: t('common.action'), align: 'center', width: 100, render: (_, r) => <Button type="primary" icon={<EyeOutlined />} ghost onClick={(e) => { e.stopPropagation(); setSelectedProduct(r); setIsModalOpen(true); }}>Detail</Button> }
    ];

    return (
        <div className="p-4 md:p-6 bg-[#f0f2f5] dark:bg-[#141414] min-h-screen transition-colors duration-300">
            <Row gutter={[16, 16]} className="mb-6">
                <Col xs={12} sm={6}><Card bordered={false} className="shadow-sm border-l-4 border-blue-500"><Statistic title={t('inventory_report.stats.products')} value={stats.totalProducts} prefix={<DatabaseOutlined />} /></Card></Col>
                <Col xs={12} sm={6}><Card bordered={false} className="shadow-sm border-l-4 border-green-500"><Statistic title={t('inventory_report.stats.items')} value={stats.totalItems} prefix={<AppstoreOutlined />} /></Card></Col>
                <Col xs={12} sm={6}><Card bordered={false} className="shadow-sm border-l-4 border-red-500"><Statistic title={t('inventory_report.stats.low_stock')} value={stats.lowStock} prefix={<WarningOutlined />} valueStyle={{color: '#cf1322'}} /></Card></Col>
                <Col xs={12} sm={6}><Card bordered={false} className="shadow-sm border-l-4 border-purple-500"><Statistic title={t('inventory_report.stats.warehouses')} value={stats.warehousesCount} prefix={<ShopOutlined />} /></Card></Col>
            </Row>

            <Card bordered={false} className="shadow-sm dark:bg-[#1f1f1f] dark:border-gray-800">
                <div className="flex flex-wrap justify-between items-center mb-5 gap-4">
                    <Title level={3} className="!mb-0 !text-[1.5rem] !text-gray-800 dark:!text-white flex items-center gap-2">📊 {t('inventory_report.title', 'Inventory Report')}</Title>
                    
                    {/* THAY ĐỔI: Nút Export mở Modal */}
                    <Button 
                        className="bg-green-600 hover:!bg-green-500 text-white border-none"
                        icon={<FileExcelOutlined />}
                        onClick={() => setIsExportModalOpen(true)}
                    >
                        {t('btn.export', 'Export Excel')}
                    </Button>
                </div>

                <div className="bg-gray-50 dark:bg-[#2a2a2a] p-4 rounded mb-4 border border-gray-200 dark:border-gray-700">
                    <Row gutter={[16, 16]}>
                        <Col xs={24} md={14}><Input prefix={<SearchOutlined />} placeholder={t('inventory_report.placeholder.search')} size="large" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} allowClear /></Col>
                        <Col xs={24} md={10} className="flex gap-2">
                            <Select placeholder={t('inventory_report.placeholder.select_warehouse')} size="large" style={{ flex: 1 }} value={filters.warehouseId} onChange={(val) => setFilters({...filters, warehouseId: val, page: 1})} allowClear>
                                {warehouses.map(w => <Option key={w.id} value={w.id}>{w.name}</Option>)}
                            </Select>
                            <Button icon={<ReloadOutlined />} size="large" onClick={() => loadData()} />
                        </Col>
                    </Row>
                </div>

                {selectedRowKeys.length > 0 && (
                    <div className="mb-3 bg-blue-50 text-blue-600 p-2 rounded border border-blue-100 flex justify-between items-center">
                        <span className="font-medium">Selected <b>{selectedRowKeys.length}</b> items</span>
                        <Button size="small" type="link" onClick={() => { setSelectedRowKeys([]); setSelectedRows([]); }}>{t('btn.clear_selection', 'Clear')}</Button>
                    </div>
                )}
                
                <Table 
                    rowSelection={rowSelection} 
                    columns={columns} 
                    dataSource={groupedData} 
                    rowKey="productSKU" 
                    loading={loading}
                    scroll={{ x: 800 }} 
                    pagination={{ pageSize: 10, showSizeChanger: true }}
                    bordered
                    rowClassName="dark:hover:bg-[#2a2a2a] cursor-pointer"
                    onRow={(record) => ({ onClick: () => { setSelectedProduct(record); setIsModalOpen(true); } })}
                />
            </Card>

            <Modal title={<div className="flex items-center gap-3"><Avatar shape="square" src={selectedProduct?.productImage} icon={<PictureOutlined />} /><div><div className="text-lg font-bold">{selectedProduct?.productName}</div><Tag color="cyan">{selectedProduct?.productSKU}</Tag></div></div>} open={isModalOpen} onCancel={() => setIsModalOpen(false)} footer={[<Button key="close" onClick={() => setIsModalOpen(false)}>{t('btn.close', 'Close')}</Button>]} width={700} centered>
                {selectedProduct && (
                    <div className="mt-4">
                        <Descriptions bordered size="small" column={2} className="mb-4">
                            <Descriptions.Item label="Total Stock"><b className="text-green-600 text-lg">{selectedProduct.totalQuantity}</b> {selectedProduct.unit}</Descriptions.Item>
                            <Descriptions.Item label="Locations">{selectedProduct.locationsCount}</Descriptions.Item>
                        </Descriptions>
                        <div className="bg-gray-50 dark:bg-[#1f1f1f] p-3 rounded-t-lg font-bold border-b dark:border-gray-700">📍 Stock Distribution</div>
                        <List itemLayout="horizontal" bordered dataSource={selectedProduct.details} className="bg-white dark:bg-[#1f1f1f]" renderItem={(item) => (
                            <List.Item>
                                <List.Item.Meta avatar={<Avatar style={{ backgroundColor: '#1890ff' }} icon={<HomeOutlined />} />} title={<span className="font-medium text-blue-600">{item.warehouseName}</span>} description={<div className="text-xs text-gray-500"><EnvironmentOutlined /> Location: <b className="text-gray-700 dark:text-gray-300">{item.locationCode}</b> <Tag className="ml-2">Zone {item.zone}</Tag></div>} />
                                <div className="text-right"><div className="text-lg font-bold text-gray-800 dark:text-white">{item.quantity}</div><div className="text-xs text-gray-400">{selectedProduct.unit}</div></div>
                            </List.Item>
                        )} />
                    </div>
                )}
            </Modal>

            {/* THÊM: Modal Export Xịn */}
            <GeneralExportModal 
                open={isExportModalOpen} 
                onClose={() => setIsExportModalOpen(false)} 
                onExport={handleExportProcess} 
                selectedCount={selectedRowKeys.length} 
                type="inventory"
            />
        </div>
    );
};

export default InventoryReportPage;