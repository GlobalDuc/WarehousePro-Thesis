/* eslint-disable react-hooks/exhaustive-deps */
import { useEffect, useState } from 'react';
import { Modal, Descriptions, Table, Tag, Typography, Button, theme, Divider, Spin, Badge, Grid } from 'antd';
import {
    UserOutlined, ClockCircleOutlined, FileTextOutlined,
    HomeOutlined, PrinterOutlined, CloseOutlined, EnvironmentOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';
import axiosClient from '../../services/axiosClient';
import { useTranslation } from 'react-i18next';
import { APP_THEME } from '../../config/themeConfig';
import { useCurrency } from '../../context/CurrencyContext';

const { Text } = Typography;
const { useBreakpoint } = Grid;

const TransactionDetailModal = ({
    open,
    onClose,
    transaction,
    transactionId,
    zIndex = 1000
}) => {
    const { t } = useTranslation();
    const { token } = theme.useToken();
    const screens = useBreakpoint(); // Hook để xử lý responsive
    const { format } = APP_THEME;
    const { formatCurrency } = useCurrency();

    const [fetchedData, setFetchedData] = useState(null);
    const [loading, setLoading] = useState(false);

    const displayData = transaction || fetchedData;

    useEffect(() => {
        if (open && transactionId && !transaction) {
            fetchTransactionDetail(transactionId);
        } else if (!open) {
            setFetchedData(null);
        }
    }, [open, transactionId, transaction]);

    const fetchTransactionDetail = async (id) => {
        setLoading(true);
        try {
            const res = await axiosClient.get(`/Transactions/${id}`);
            setFetchedData(res.data);
        } catch (error) {
            console.error("Lỗi lấy chi tiết đơn hàng:", error);
        } finally {
            setLoading(false);
        }
    };

    if (!open) return null;

    const handlePrint = () => {
        window.print();
    };

    if (loading) {
        return (
            <Modal open={open} onCancel={onClose} footer={null} centered width={700} zIndex={zIndex}>
                <div style={{ padding: 60, textAlign: 'center' }}>
                    <Spin size="large" tip={t('common.loading_data', 'Loading transaction details...')} />
                </div>
            </Modal>
        );
    }

    if (!displayData) return null;

    const isImport = displayData.type === 'IMPORT';

    // --- CẤU HÌNH CỘT RESPONSIVE ---
    const columns = [
        {
            title: t('product.col.sku', 'SKU'),
            dataIndex: 'productSku',
            width: 100,
            fixed: screens.md ? 'left' : false, // Ghim cột SKU bên trái trên màn hình lớn
            render: (text, record) => <Tag style={{ margin: 0 }}>{text || record.sku || '---'}</Tag>
        },
        {
            title: t('product.col.name', 'Product Name'),
            dataIndex: 'productName',
            minWidth: 180,
            ellipsis: true,
            render: (text, record) => (
                <div style={{ fontWeight: 500, color: token.colorText }}>
                    {text || record.product?.name || t('transaction.detail_modal.product_deleted', 'Product Deleted')}
                </div>
            )
        },
        {
            title: t('transaction.detail_modal.location', 'Location'),
            dataIndex: 'locationCode',
            width: 130,
            align: 'center',
            render: (code, record) => {
                const displayCode = code || record.location?.code || record.productLocation?.code;

                return (
                    <Tag color="geekblue" icon={<EnvironmentOutlined />} style={{ margin: 0 }}>
                        {displayCode && displayCode !== "" ? displayCode : t('common.not_assigned', 'N/A')}
                        {record.zone ? ` (${record.zone})` : ''}
                    </Tag>
                );
            }
        },
        {
            title: t('transaction.detail_modal.qty', 'Qty'),
            dataIndex: 'quantity',
            align: 'center',
            width: 80,
            render: (val) => <b style={{ color: token.colorPrimary }}>{val}</b>
        },
        {
            title: t('transaction.detail_modal.price', 'Price'),
            dataIndex: 'unitPrice',
            align: 'right',
            width: 130,
            render: (val, record) => formatCurrency(val || record.price || 0)
        },
        {
            title: t('transaction.detail_modal.amount', 'Amount'),
            align: 'right',
            width: 140,
            fixed: screens.md ? 'right' : false, // Ghim cột tổng tiền bên phải trên màn hình lớn
            render: (_, record) => {
                const price = record.unitPrice || record.price || 0;
                return (
                    <b style={{ color: token.colorError }}>
                        {formatCurrency(record.quantity * price)}
                    </b>
                );
            }
        }
    ];

    return (
        <Modal
            title={
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <FileTextOutlined style={{ fontSize: 24, color: token.colorPrimary }} />
                    <span style={{ fontSize: 18 }}>
                        {isImport
                            ? t('transaction.detail_modal.title_import', 'Import Detail')
                            : t('transaction.detail_modal.title_export', 'Export Detail')}
                    </span>
                    <Tag color={token.colorPrimary} style={{ fontSize: 14, padding: '2px 8px', marginLeft: 'auto' }}>
                        #{displayData.id ? displayData.id.toString().substring(0, 8).toUpperCase() : '---'}
                    </Tag>
                </div>
            }
            open={open}
            onCancel={onClose}
            width={screens.md ? 1000 : '95%'} // Mở rộng Modal trên máy tính, co lại trên mobile
            zIndex={zIndex}
            centered
            footer={[
                <Button key="print" icon={<PrinterOutlined />} onClick={handlePrint} className="hidden-mobile">
                    {t('transaction.detail_modal.print_btn', 'Print')}
                </Button>,
                <Button key="close" type="primary" onClick={onClose} icon={<CloseOutlined />}>
                    {t('btn.close', 'Close')}
                </Button>
            ]}
        >
            <Descriptions
                bordered
                column={{ xs: 1, sm: 1, md: 2 }}
                size="small"
                layout="vertical"
                style={{ marginTop: 10 }}
            >
                <Descriptions.Item label={<><UserOutlined /> {t('transaction.detail_modal.creator', 'Creator')}</>}>
                    <b style={{ color: token.colorTextHeading }}>{displayData.createdBy || 'Admin'}</b>
                </Descriptions.Item>

                <Descriptions.Item label={<><ClockCircleOutlined /> {t('transaction.detail_modal.time', 'Time')}</>}>
                    {dayjs(displayData.transactionDate).format(format.dateTime)}
                </Descriptions.Item>

                <Descriptions.Item label={t('transaction.detail_modal.type', 'Type')}>
                    <Badge status={isImport ? "success" : "error"} text={
                        <span style={{ color: isImport ? token.colorSuccess : token.colorError, fontWeight: 'bold' }}>
                            {isImport ? t('transaction.detail_modal.type_import_label', 'Import') : t('transaction.detail_modal.type_export_label', 'Export')}
                        </span>
                    } />
                </Descriptions.Item>

                <Descriptions.Item label={<><HomeOutlined /> {t('transaction.detail_modal.warehouse', 'Warehouse')}</>}>
                    <b style={{ color: token.colorLink }}>{displayData.warehouseName || displayData.warehouse?.name || '---'}</b>
                </Descriptions.Item>

                <Descriptions.Item label={t('transaction.detail_modal.note', 'Note')} span={2}>
                    {displayData.note || <span style={{ color: token.colorTextQuaternary }}>{t('common.no_note', 'No note')}</span>}
                </Descriptions.Item>
            </Descriptions>

            <Divider orientation="left" style={{ fontSize: '14px', margin: '16px 0' }}>
                📦 {t('transaction.detail_modal.items_list', 'Items List')}
            </Divider>

            <Table
                dataSource={displayData.details || displayData.transactionDetails || []}
                columns={columns}
                pagination={false}
                rowKey={(record) => record.id || Math.random()}
                bordered
                size="small"
                // 🔥 Responsive Scroll: Trên mobile cho phép cuộn ngang (800px)
                scroll={{ x: 850, y: 400 }}
                summary={(pageData) => {
                    let total = 0;
                    pageData.forEach(({ quantity, unitPrice, price }) => {
                        total += quantity * (unitPrice || price || 0);
                    });

                    const finalTotal = displayData.totalAmount || total;

                    return (
                        <Table.Summary.Row style={{ background: token.colorFillAlter }}>
                            {/* colSpan=5 vì chúng ta đã thêm cột Location */}
                            <Table.Summary.Cell index={0} colSpan={screens.md ? 5 : 4} align='right'>
                                <strong style={{ marginRight: 10 }}>{t('transaction.detail_modal.total', 'Total')}:</strong>
                            </Table.Summary.Cell>
                            <Table.Summary.Cell index={1} align='right'>
                                <Text type="danger" strong style={{ fontSize: 16 }}>
                                    {formatCurrency(finalTotal)}
                                </Text>
                            </Table.Summary.Cell>
                        </Table.Summary.Row>
                    );
                }}
            />
        </Modal>
    );
};

export default TransactionDetailModal;