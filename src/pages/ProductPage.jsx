/* eslint-disable no-unused-vars */
import { useEffect, useState, useRef } from 'react';
import { Card, Button, Typography, message, Upload, Input, Space, Popover, QRCode, Dropdown } from 'antd';
import {
    PlusOutlined, ReloadOutlined, UploadOutlined, DownloadOutlined,
    PrinterOutlined, QrcodeOutlined, SearchOutlined, 
    FileExcelOutlined
} from '@ant-design/icons';
import { getCurrentUser } from '../services/authService';
import ProductTable from '../components/product/ProductTable';
import ProductModal from '../components/product/ProductModal';
import ScannedProductDetailModal from '../components/product/ScannedProductDetailModal';
// Import Modal Mới
import GeneralExportModal from '../components/common/GeneralExportModal'; 
import { getProducts, createProduct, updateProduct, deleteProduct, importProducts } from '../services/productService';
import { APP_THEME } from '../config/themeConfig';
import { useTranslation } from 'react-i18next';
import { useExcelExport } from '../hooks/useExcelExport';

const { Title } = Typography;

const ProductPage = () => {
    // 1. Hooks
    const { t } = useTranslation();
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(false);
    
    // Modal States
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isExportModalOpen, setIsExportModalOpen] = useState(false); // <--- State mới
    const [editingProduct, setEditingProduct] = useState(null);
    const [detailProductSku, setDetailProductSku] = useState(null);

    const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
    const [searchText, setSearchText] = useState('');
    const debounceTimeout = useRef(null);

    // Selection States
    const [selectedRowKeys, setSelectedRowKeys] = useState([]);
    const [selectedRows, setSelectedRows] = useState([]);

    const { exportToExcel } = useExcelExport();
    const user = getCurrentUser();
    const isAdmin = user?.role === 'Admin';

    // 2. Load Data Function
    const loadData = async (page = 1, size = 10, search = '') => {
        setLoading(true);
        try {
            const data = await getProducts({ page, size, search });
            if (data.items) {
                setProducts(data.items);
                setPagination({ current: data.pageNumber, pageSize: data.pageSize, total: data.totalCount });
            } else {
                setProducts(data);
                setPagination(prev => ({ ...prev, total: data.length }));
            }
        } catch {
            // Error handled by interceptor
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { loadData(1, 10, ''); }, []);

    useEffect(() => {
        if (debounceTimeout.current) clearTimeout(debounceTimeout.current);
        debounceTimeout.current = setTimeout(() => {
            setSelectedRowKeys([]); setSelectedRows([]);
            loadData(1, pagination.pageSize, searchText);
        }, 400);
        return () => clearTimeout(debounceTimeout.current);
    }, [pagination.pageSize, searchText]);

    const handleSearchChange = (e) => setSearchText(e.target.value);
    const handleTableChange = (newPagination) => loadData(newPagination.current, newPagination.pageSize, searchText);

    // --- LOGIC EXPORT MỚI ---
    const exportColumns = [
        { title: 'No.', formatter: (_, index) => index + 1 },
        { title: 'SKU', dataIndex: 'sku' },
        { title: 'Name', dataIndex: 'name' },
        { title: 'Category', dataIndex: 'category', formatter: (item) => item.category?.name || item.categoryName || '' },
        { title: 'Unit', dataIndex: 'unit' },
        { title: 'Price', dataIndex: 'price' },
        { title: 'Quantity', dataIndex: 'quantity' },
    ];

    // Hàm xử lý khi user bấm nút "Xác nhận" trong Modal
    const handleExportProcess = async (type) => {
        let dataToExport = [];
        let fileNameType = '';

        try {
            if (type === 'selected') {
                if (selectedRows.length === 0) {
                    message.warning(t('product.msg.no_selection', 'Please select products first!'));
                    return;
                }
                dataToExport = selectedRows;
                fileNameType = 'Selected';
            } else {
                // Export All: Gọi API lấy hết (pageSize lớn)
                message.loading({ content: t('msg.downloading_data', 'Downloading data...'), key: 'export' });
                const res = await getProducts({ page: 1, size: 100000, search: searchText });
                dataToExport = res.items ? res.items : res;
                fileNameType = 'All';
            }

            exportToExcel({
                data: dataToExport,
                columns: exportColumns,
                fileName: `Product_List_${fileNameType}_${new Date().getTime()}.xlsx`,
                sheetName: 'Products'
            });

            setIsExportModalOpen(false);
            if (type === 'selected') {
                setSelectedRowKeys([]);
                setSelectedRows([]);
            }
            message.success({ content: t('msg.export_success', 'Export successful!'), key: 'export' });

        } catch (error) {
            console.error(error);
            message.error({ content: t('msg.export_error', 'Export failed!'), key: 'export' });
        }
    };

    // --- Cấu hình Selection ---
    const rowSelection = {
        selectedRowKeys,
        onChange: (keys, rows) => { setSelectedRowKeys(keys); setSelectedRows(rows); },
        preserveSelectedRowKeys: true
    };

    // ... (Các hàm CRUD cũ giữ nguyên để code gọn)
    const handleDelete = async (id) => {
        try { await deleteProduct(id); message.success(t('product.msg.delete_success')); loadData(pagination.current, pagination.pageSize, searchText); } 
        catch { message.error(t('product.msg.delete_error')); }
    };
    const handleSave = async (values) => {
        try {
            if (editingProduct) { await updateProduct(editingProduct.id, { ...values, id: editingProduct.id }); message.success(t('product.msg.update_success')); } 
            else { await createProduct(values); message.success(t('product.msg.create_success')); }
            setIsModalOpen(false); loadData(pagination.current, pagination.pageSize, searchText);
        } catch { message.error(t('product.msg.error')); }
    };
    const handleImport = async (info) => {
        try { message.loading({ content: t('product.msg.import_processing'), key: 'import' }); await importProducts(info.file); message.success({ content: t('product.msg.import_success'), key: 'import' }); loadData(1, pagination.pageSize, searchText); } 
        catch { message.error({ content: t('product.msg.import_error'), key: 'import' }); }
    };
    
    // QR Code logic (giữ nguyên, rút gọn để hiển thị logic export)
    const qrColumnRender = (_, r) => {
        const url = `${window.location.origin}/scan/product/${r.sku}`;
        return (
            <div onClick={e => e.stopPropagation()}>
                <Popover content={<QRCode value={url} />} trigger="click">
                    <Button type="text" icon={<QrcodeOutlined style={{color: APP_THEME.colors.primary}}/>} />
                </Popover>
            </div>
        );
    };

    return (
        <div className="p-6 bg-[#f0f2f5] dark:bg-[#141414] min-h-screen transition-colors duration-300">
            <Card className="shadow-sm dark:bg-[#1f1f1f] dark:border-gray-800" bodyStyle={{ padding: '0px' }}>
                <div className="p-5 border-b border-gray-100 dark:border-gray-800 flex flex-wrap justify-between items-center gap-4">
                    <div className="flex flex-wrap items-center gap-4">
                        <Title level={4} className="!mb-0 !text-gray-800 dark:!text-white flex items-center gap-2">📦 {t('product.title', 'Product Management')}</Title>
                        <Input prefix={<SearchOutlined className="text-gray-400" />} placeholder={t('product.placeholder.search')} value={searchText} onChange={handleSearchChange} style={{ width: 250 }} allowClear className="hidden md:flex" />
                    </div>

                    <div className="flex flex-wrap gap-2">
                        {/* THAY ĐỔI: Dùng Modal Export thay vì Dropdown */}
                        <Button 
                            className="bg-green-600 hover:!bg-green-500 text-white border-none"
                            icon={<FileExcelOutlined />}
                            onClick={() => setIsExportModalOpen(true)}
                        >
                            {t('btn.export', 'Export Excel')}
                        </Button>

                        <Button icon={<DownloadOutlined />} href="/template_import.xlsx" download="Mau_Nhap_Hang.xlsx" className="hidden lg:flex">{t('product.btn.download_template')}</Button>
                        <Upload showUploadList={false} beforeUpload={(f) => { handleImport({ file: f }); return false; }}><Button icon={<UploadOutlined />}>{t('product.btn.import')}</Button></Upload>
                        <Button icon={<ReloadOutlined />} onClick={() => loadData(pagination.current, pagination.pageSize, searchText)}>{t('btn.refresh')}</Button>
                        <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditingProduct(null); setIsModalOpen(true); }}>{t('product.btn.add_new')}</Button>
                    </div>
                    
                    <Input prefix={<SearchOutlined />} placeholder={t('product.placeholder.search')} value={searchText} onChange={handleSearchChange} allowClear className="flex md:hidden w-full mt-2" />
                </div>

                {selectedRowKeys.length > 0 && (
                    <div className="px-5 py-2 bg-blue-50 text-blue-600 border-b border-blue-100 flex justify-between items-center animate-fade-in">
                        <span className="font-medium">Selected <b>{selectedRowKeys.length}</b> products</span>
                        <Button size="small" type="link" onClick={() => { setSelectedRowKeys([]); setSelectedRows([]); }}>{t('btn.clear_selection', 'Clear')}</Button>
                    </div>
                )}

                <ProductTable 
                    rowSelection={rowSelection} 
                    products={products} 
                    loading={loading} 
                    onDelete={isAdmin ? handleDelete : null} 
                    onEdit={(p) => { setEditingProduct(p); setIsModalOpen(true); }} 
                    pagination={pagination} 
                    onChange={handleTableChange} 
                    qrRender={qrColumnRender} 
                    onRowClick={(r) => setDetailProductSku(r.sku)} 
                />
            </Card>

            <ProductModal open={isModalOpen} onClose={() => setIsModalOpen(false)} onSubmit={handleSave} initialValues={editingProduct} />
            <ScannedProductDetailModal open={!!detailProductSku} onClose={() => setDetailProductSku(null)} sku={detailProductSku} />
            
            {/* THÊM: Modal Export Xịn */}
            <GeneralExportModal 
                open={isExportModalOpen} 
                onClose={() => setIsExportModalOpen(false)} 
                onExport={handleExportProcess} 
                selectedCount={selectedRowKeys.length} 
                type="product"
            />
        </div>
    );
};

export default ProductPage;