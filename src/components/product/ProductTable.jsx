import React, { useState } from 'react';
import { Table, Tag, Button, Popconfirm, Tooltip, Space, Popover, QRCode, Typography } from 'antd';
import { EditOutlined, DeleteOutlined, PrinterOutlined, QrcodeOutlined, PictureOutlined } from '@ant-design/icons';
import { APP_THEME } from '../../config/themeConfig'; 
import { useTranslation } from 'react-i18next';

const { Text } = Typography;

const ProductTable = ({ 
    products, 
    loading, 
    onEdit, 
    onDelete, 
    pagination, 
    onChange, 
    qrRender, 
    onRowClick,
    rowSelection
}) => {
    const { t } = useTranslation();
    const [printProduct, setPrintProduct] = useState(null);
    const { format } = APP_THEME;

    // Hàm xử lý in tem
    const handlePrintLabel = (record) => {
        setPrintProduct(record);
        setTimeout(() => {
            window.print();
        }, 500);
    };

    const columns = [
        {
            title: t('product.col.name'),
            dataIndex: 'name',
            key: 'name',
            width: 280,
            render: (text, record) => (
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div className="w-10 h-10 rounded border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 flex items-center justify-center overflow-hidden">
                        {record.imageUrl ? (
                            <img 
                                src={record.imageUrl} 
                                alt="img" 
                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                onError={(e) => { e.target.style.display = 'none'; }} 
                            />
                        ) : (
                            <PictureOutlined className="text-gray-400 text-lg" />
                        )}
                    </div>
                    <div>
                        <div className="font-bold leading-tight text-gray-800 dark:text-gray-100">{text}</div>
                        <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">{record.category}</div>
                    </div>
                </div>
            ),
        },
        {
            title: t('product.col.sku'),
            dataIndex: 'sku',
            key: 'sku',
            width: 120,
            render: (sku) => <Tag className="font-mono font-bold">{sku}</Tag>,
        },
        // Cột QR Code
        {
            title: t('product.qr.title'),
            key: 'qr',
            align: 'center',
            width: 80,
            render: qrRender ? qrRender : (_, record) => (
                <Popover
                    content={
                        <div className="flex flex-col items-center p-3 dark:bg-[#1f1f1f] rounded" style={{ minWidth: 180, textAlign: 'center' }}>
                            <div className="mb-2 text-xs text-gray-400">{t('product.table.qr_scan_hint')}</div>
                            <div className="bg-white p-2 rounded">
                                {/* Fix QR Dark Mode */}
                                <QRCode value={record.sku || 'UNKNOWN'} size={140} color="#000" style={{backgroundColor: '#fff'}} bordered={false} />
                            </div>
                            <div className="font-bold mt-2 text-lg dark:text-white">{record.sku}</div>
                            <div className="text-xs text-gray-500 dark:text-gray-400 mb-3 max-w-[160px] truncate">
                                {record.name}
                            </div>
                            <Button type="primary" size="small" icon={<PrinterOutlined />} onClick={() => handlePrintLabel(record)} block>
                                {t('product.table.print_label')}
                            </Button>
                        </div>
                    }
                    title={<div className="text-center dark:text-white">{t('product.table.qr_popover_title')}</div>}
                    trigger="click"
                >
                    <Button type="text" icon={<QrcodeOutlined style={{ fontSize: '20px', color: APP_THEME.colors.primary }} />} />
                </Popover>
            )
        },
        {
            title: t('product.col.price'),
            dataIndex: 'price',
            key: 'price',
            width: 120,
            align: 'right',
            render: (price) => <span className="font-medium text-gray-700 dark:text-gray-300">{format.currency(price)}</span>,
        },
        {
            title: t('inventory_report.col.quantity'), // Tận dụng từ vựng chung "Tồn kho" hoặc thêm key mới
            dataIndex: 'stockQuantity',
            key: 'stockQuantity',
            align: 'center',
            width: 100,
            render: (qty, record) => {
                let colorClass = 'text-green-600 dark:text-green-500';
                if (qty === 0) colorClass = 'text-red-600 dark:text-red-500';
                else if (qty <= (record.minStockLevel || 10)) colorClass = 'text-orange-500';
                
                return (
                    <span className={`font-bold ${colorClass}`}>
                        {format.compactNumber(qty)} <span className="text-[10px] text-gray-400 font-normal ml-1">{record.unit}</span>
                    </span>
                );
            },
        },
        {
            title: t('product.col.action'),
            key: 'action',
            align: 'center',
            width: 100,
            fixed: 'right',
            render: (_, record) => (
                <Space>
                    <Tooltip title={t('product.table.action_edit')}>
                        <Button 
                            type="text" 
                            icon={<EditOutlined />} 
                            className="text-blue-600 hover:text-blue-500 dark:text-blue-400"
                            onClick={() => onEdit(record)} 
                        />
                    </Tooltip>
                    {onDelete && (
                        <Popconfirm
                            title={t('product.table.confirm_delete')}
                            onConfirm={() => onDelete(record.id)}
                            okText={t('product.table.action_delete')}
                            cancelText={t('product.modal.cancel')}
                            okButtonProps={{ danger: true }}
                        >
                            <Tooltip title={t('product.table.action_delete')}>
                                <Button type="text" danger icon={<DeleteOutlined />} />
                            </Tooltip>
                        </Popconfirm>
                    )}
                </Space>
            ),
        },
    ];

    return (
        <>
            <Table
                // 👇 Cập nhật: Kích hoạt tính năng chọn dòng
                rowSelection={rowSelection}
                
                dataSource={products}
                columns={columns}
                loading={loading}
                rowKey="id"
                pagination={pagination}
                onChange={onChange}    
                scroll={{ x: 1000 }}
                size="middle"
                rowClassName="dark:hover:bg-[#2a2a2a]"
                onRow={(record) => {
                return {
                    onClick: () => {
                        if (onRowClick) onRowClick(record);
                    },
                    style: { cursor: 'pointer' } // Biến con trỏ thành bàn tay
                };
            }}
            />

            {/* 👇 KHU VỰC IN TEM (CHỈ HIỆN KHI IN) 👇 */}
            <div id="printable-area">
                {printProduct && (
                    <div className="print-label-container">
                        <div className="print-header">
                            <div className="print-title">{t('product.table.print_template_title')}</div>
                            <div className="print-store">{t('product.table.print_template_store')}</div>
                        </div>
                        
                        <div className="print-body">
                            <div className="print-qr">
                                {/* Fix QR Print color */}
                                <QRCode value={printProduct.sku} size={150} color="#000" style={{backgroundColor: '#fff'}} bordered={false} />
                            </div>
                            <div className="print-info">
                                <div className="print-sku">{printProduct.sku}</div>
                                <div className="print-name">{printProduct.name}</div>
                                <div className="print-price">{format.currency(printProduct.price)}</div>
                            </div>
                        </div>
                        
                        <div className="print-footer">
                            {t('product.table.print_date')}: {new Date().toLocaleDateString('vi-VN')}
                        </div>
                    </div>
                )}
            </div>

            {/* CSS IN ẤN (Giữ nguyên logic cũ, chỉ cần đảm bảo class đúng) */}
            <style>{`
                #printable-area { display: none; }
                @media print {
                    body * { visibility: hidden; }
                    #printable-area, #printable-area * { visibility: visible; }
                    #printable-area {
                        position: absolute; left: 0; top: 0; width: 100%; height: 100%;
                        display: flex; justify-content: center; align-items: center; background: white;
                    }
                    .print-label-container {
                        width: 100mm; height: 60mm; border: 2px solid #000; padding: 10px;
                        box-sizing: border-box; display: flex; flex-direction: column; justify-content: space-between;
                        font-family: Arial, Helvetica, sans-serif;
                    }
                    .print-header { display: flex; justify-content: space-between; border-bottom: 1px dashed #000; padding-bottom: 5px; margin-bottom: 10px; }
                    .print-title { font-weight: bold; font-size: 14px; }
                    .print-store { font-size: 10px; text-transform: uppercase; }
                    .print-body { display: flex; align-items: center; gap: 15px; flex-grow: 1; }
                    .print-info { text-align: left; flex: 1; }
                    .print-sku { font-weight: 900; font-size: 24px; letter-spacing: 1px; margin-bottom: 5px; }
                    .print-name { font-size: 14px; line-height: 1.2; margin-bottom: 10px; max-height: 34px; overflow: hidden; }
                    .print-price { font-weight: bold; font-size: 18px; }
                    .print-footer { border-top: 1px dashed #000; padding-top: 5px; text-align: right; font-size: 10px; font-style: italic; }
                    .ant-popover, .ant-tooltip { display: none !important; }
                }
            `}</style>
        </>
    );
};

export default ProductTable;