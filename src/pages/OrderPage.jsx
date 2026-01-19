/* eslint-disable react-hooks/exhaustive-deps */
import { useEffect, useState, useMemo } from 'react';
import { 
    Card, Table, Tag, Button, message, Popconfirm, Space, Typography, 
    Grid, Tabs, Statistic, Row, Col, Badge, Input, Tooltip, List, Avatar 
} from 'antd';
import { 
    ReloadOutlined, CheckCircleOutlined, CloseCircleOutlined, 
    CarOutlined, ShoppingOutlined, EyeOutlined, SearchOutlined,
    ClockCircleOutlined, DollarOutlined
} from '@ant-design/icons';
import { getTransactions, updateTransactionStatus } from '../services/transactionService';
import TransactionDetailModal from '../components/transaction/TransactionDetailModal';
import dayjs from 'dayjs';
import { APP_THEME } from '../config/themeConfig';
import { useTranslation } from 'react-i18next';

// 👇 1. IMPORT HOOK TIỀN TỆ (Chỉnh lại đường dẫn đúng với file bạn lưu)
import { useCurrency } from '../context/CurrencyContext'; 

const { Title } = Typography;
const { useBreakpoint } = Grid;
const { TabPane } = Tabs;

const OrderPage = () => {
    const { t } = useTranslation();
    
    // 👇 2. SỬ DỤNG HOOK (Lấy hàm formatCurrency từ Context)
    const { formatCurrency, loading: rateLoading } = useCurrency(); 

    const screens = useBreakpoint();
    const [orders, setOrders] = useState([]);
    const [filteredOrders, setFilteredOrders] = useState([]);
    const [loading, setLoading] = useState(false);
    const [detailTransactionId, setDetailTransactionId] = useState(null);
    const [activeTab, setActiveTab] = useState('ALL');
    const [searchText, setSearchText] = useState('');

    // --- LOAD DATA ---
    const loadData = async () => {
        setLoading(true);
        try {
            const data = await getTransactions();
            const exportOrders = data
                .filter(t => t.type === 'EXPORT')
                .sort((a, b) => new Date(b.transactionDate) - new Date(a.transactionDate));
            
            setOrders(exportOrders);
            setFilteredOrders(exportOrders);
        } catch (error) {
            console.error(error);
            message.error(t('order.msg.load_error', 'Failed to load orders'));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { loadData(); }, []);

    // --- FILTER LOGIC ---
    useEffect(() => {
        let result = [...orders];
        if (activeTab !== 'ALL') {
            result = result.filter(o => o.status === activeTab);
        }
        if (searchText) {
            const lower = searchText.toLowerCase();
            result = result.filter(o => 
                o.id.toLowerCase().includes(lower) || 
                (o.note && o.note.toLowerCase().includes(lower))
            );
        }
        setFilteredOrders(result);
    }, [orders, activeTab, searchText]);

    // --- STATS LOGIC ---
    const stats = useMemo(() => {
        const pending = orders.filter(o => o.status === 'PENDING').length;
        const shipping = orders.filter(o => o.status === 'SHIPPING').length;
        const completed = orders.filter(o => o.status === 'COMPLETED').length;
        const totalRevenue = orders
            .filter(o => o.status === 'COMPLETED')
            .reduce((sum, o) => sum + o.totalAmount, 0);

        return { pending, shipping, completed, totalRevenue };
    }, [orders]);

    const handleChangeStatus = async (id, newStatus) => {
        try {
            await updateTransactionStatus(id, newStatus);
            message.success(t('order.msg.update_success', 'Order status updated successfully'));
            loadData();
        } catch {
            message.error(t('order.msg.update_error', 'Failed to update status'));
        }
    };

    const renderStatusTag = (status) => {
        switch(status) {
            case 'PENDING': return <Tag color="orange" icon={<ClockCircleOutlined />}>{t('order.status.pending', 'Pending')}</Tag>;
            case 'SHIPPING': return <Tag color="processing" icon={<CarOutlined />}>{t('order.status.shipping', 'Shipping')}</Tag>;
            case 'COMPLETED': return <Tag color="success" icon={<CheckCircleOutlined />}>{t('order.status.completed', 'Completed')}</Tag>;
            case 'CANCELLED': return <Tag color="error" icon={<CloseCircleOutlined />}>{t('order.status.cancelled', 'Cancelled')}</Tag>;
            default: return <Tag>{status}</Tag>;
        }
    };

    // --- COLUMNS ---
    const columns = [
        { 
            title: t('order.table.code', 'Order Code'), 
            dataIndex: 'id', 
            width: 120,
            render: id => <Tag color="geekblue">#{id.substring(0, 8).toUpperCase()}</Tag> 
        },
        { 
            title: t('order.table.date', 'Date'), 
            dataIndex: 'transactionDate', 
            width: 150,
            render: d => <span className="text-gray-500">{dayjs(d).format('YYYY-MM-DD HH:mm')}</span> 
        },
        { 
            title: t('order.table.customer', 'Customer'), 
            dataIndex: 'note',
            render: (note) => (
                <div className="flex items-center gap-2">
                    <Avatar size="small" icon={<ShoppingOutlined />} className="bg-blue-100 text-blue-600" />
                    <span className="truncate max-w-[200px]" title={note}>{note || t('order.customer_default', 'Walk-in Customer')}</span>
                </div>
            )
        }, 
        { 
            title: t('order.table.total', 'Total Amount'), 
            dataIndex: 'totalAmount', 
            align: 'right',
            width: 150,
            // 👇 3. SỬ DỤNG HÀM FORMAT TỪ CONTEXT
            render: v => <b className="text-red-600 dark:text-red-400">{formatCurrency(v)}</b> 
        },
        { 
            title: t('order.table.status', 'Status'), 
            dataIndex: 'status', 
            align: 'center', 
            width: 140,
            render: renderStatusTag 
        },
        {
            title: t('order.table.action', 'Action'),
            align: 'center',
            width: 160,
            fixed: screens.md ? 'right' : false,
            render: (_, record) => (
                <Space>
                    {record.status === 'PENDING' && (
                        <Tooltip title={t('order.btn.ship', 'Ship')}>
                            <Button type="primary" shape="circle" size="small" icon={<CarOutlined />} onClick={(e) => { e.stopPropagation(); handleChangeStatus(record.id, 'SHIPPING'); }} />
                        </Tooltip>
                    )}
                    {record.status === 'SHIPPING' && (
                        <Tooltip title={t('order.btn.complete', 'Complete')}>
                            <Button type="primary" shape="circle" size="small" icon={<CheckCircleOutlined />} className="bg-green-600 border-green-600 hover:bg-green-500" onClick={(e) => { e.stopPropagation(); handleChangeStatus(record.id, 'COMPLETED'); }} />
                        </Tooltip>
                    )}
                    {(record.status === 'PENDING' || record.status === 'SHIPPING') && (
                        <Popconfirm title={t('order.confirm_cancel.title', 'Cancel?')} onConfirm={(e) => { e?.stopPropagation(); handleChangeStatus(record.id, 'CANCELLED'); }} okButtonProps={{ danger: true }}>
                            <Button danger shape="circle" size="small" icon={<CloseCircleOutlined />} onClick={(e) => e.stopPropagation()} />
                        </Popconfirm>
                    )}
                    <Tooltip title={t('order.btn.detail', 'Detail')}>
                        <Button shape="circle" size="small" icon={<EyeOutlined />} onClick={(e) => { e.stopPropagation(); setDetailTransactionId(record.id); }} />
                    </Tooltip>
                </Space>
            )
        }
    ];

    return (
        <div className="p-4 md:p-6 bg-[#f0f2f5] dark:bg-[#141414] min-h-screen transition-colors duration-300">
            {/* STATS */}
            <Row gutter={[16, 16]} className="mb-6">
                <Col xs={12} sm={6}><Card bordered={false} className="shadow-sm border-t-4 border-orange-500"><Statistic title={t('order.status.pending', 'Pending')} value={stats.pending} prefix={<ClockCircleOutlined />} valueStyle={{ color: '#faad14' }} /></Card></Col>
                <Col xs={12} sm={6}><Card bordered={false} className="shadow-sm border-t-4 border-blue-500"><Statistic title={t('order.status.shipping', 'Shipping')} value={stats.shipping} prefix={<CarOutlined />} valueStyle={{ color: '#1890ff' }} /></Card></Col>
                <Col xs={12} sm={6}><Card bordered={false} className="shadow-sm border-t-4 border-green-500"><Statistic title={t('order.status.completed', 'Completed')} value={stats.completed} prefix={<CheckCircleOutlined />} valueStyle={{ color: '#52c41a' }} /></Card></Col>
                <Col xs={24} sm={6}>
                    <Card bordered={false} className="shadow-sm border-t-4 border-red-500 bg-gradient-to-r from-red-50 to-white dark:from-red-900/10 dark:to-[#1f1f1f]">
                        {/* 👇 ÁP DỤNG FORMAT TIỀN TỆ VÀO STATISTIC (formatter) */}
                        <Statistic 
                            title={t('order.stats.revenue', 'Total Revenue')} 
                            value={stats.totalRevenue} 
                            prefix={<DollarOutlined />} 
                            formatter={val => rateLoading ? '...' : formatCurrency(val)} 
                            valueStyle={{ color: '#cf1322', fontWeight: 'bold' }} 
                        />
                    </Card>
                </Col>
            </Row>

            {/* MAIN CARD */}
            <Card className="shadow-md dark:bg-[#1f1f1f] dark:border-gray-800" bodyStyle={{ padding: 0 }}>
                <div className="p-4 border-b border-gray-100 dark:border-gray-800">
                    <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-4">
                        <div><Title level={4} className="!mb-0 !text-gray-800 dark:!text-white flex items-center gap-2">📦 {t('order.title', 'Order Management')}</Title></div>
                        <div className="flex gap-2 w-full md:w-auto">
                            <Input prefix={<SearchOutlined />} placeholder={t('order.search_placeholder', 'Search...')} value={searchText} onChange={e => setSearchText(e.target.value)} className="w-full md:w-64" allowClear />
                            <Button icon={<ReloadOutlined />} onClick={loadData} />
                        </div>
                    </div>
                    <Tabs activeKey={activeTab} onChange={setActiveTab} type="card" className="mb-[-17px]">
                        <TabPane tab={t('common.all', 'All')} key="ALL" />
                        <TabPane tab={<Badge status="warning" text={t('order.status.pending', 'Pending')} />} key="PENDING" />
                        <TabPane tab={<Badge status="processing" text={t('order.status.shipping', 'Shipping')} />} key="SHIPPING" />
                        <TabPane tab={<Badge status="success" text={t('order.status.completed', 'Completed')} />} key="COMPLETED" />
                        <TabPane tab={<Badge status="error" text={t('order.status.cancelled', 'Cancelled')} />} key="CANCELLED" />
                    </Tabs>
                </div>

                {screens.md ? (
                    <Table 
                        dataSource={filteredOrders} columns={columns} loading={loading} rowKey="id" pagination={{ pageSize: 8 }} 
                        rowClassName="cursor-pointer hover:bg-gray-50 dark:hover:bg-[#2a2a2a]"
                        onRow={(record) => ({ onClick: () => setDetailTransactionId(record.id) })}
                    />
                ) : (
                    <div className="p-4 bg-gray-50 dark:bg-[#111]">
                        <List
                            grid={{ gutter: 16, column: 1 }}
                            dataSource={filteredOrders}
                            loading={loading}
                            renderItem={item => (
                                <List.Item>
                                    <Card className="shadow-sm border-0 rounded-xl overflow-hidden" bodyStyle={{ padding: '16px' }} onClick={() => setDetailTransactionId(item.id)}>
                                        <div className="flex justify-between items-start mb-2"><Tag color="geekblue">#{item.id.substring(0, 8).toUpperCase()}</Tag>{renderStatusTag(item.status)}</div>
                                        <div className="flex items-center gap-2 mb-3"><Avatar size="small" icon={<ShoppingOutlined />} className="bg-blue-100 text-blue-600" /><span className="font-semibold text-gray-700 dark:text-gray-300 truncate">{item.note || t('order.customer_default', 'Walk-in Customer')}</span></div>
                                        <div className="flex justify-between items-end border-t border-gray-100 dark:border-gray-800 pt-3 mt-2">
                                            <div className="text-xs text-gray-400">{dayjs(item.transactionDate).format('YYYY-MM-DD HH:mm')}</div>
                                            {/* 👇 4. FORMAT TRONG LIST MOBILE */}
                                            <div className="text-lg font-bold text-red-600">{formatCurrency(item.totalAmount)}</div>
                                        </div>
                                        {(item.status === 'PENDING' || item.status === 'SHIPPING') && (
                                            <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-dashed border-gray-200">
                                                {item.status === 'PENDING' && <Button type="primary" block icon={<CarOutlined />} onClick={(e) => {e.stopPropagation(); handleChangeStatus(item.id, 'SHIPPING')}}>{t('order.btn.ship', 'Ship')}</Button>}
                                                {item.status === 'SHIPPING' && <Button type="primary" block icon={<CheckCircleOutlined />} className="bg-green-600" onClick={(e) => {e.stopPropagation(); handleChangeStatus(item.id, 'COMPLETED')}}>{t('order.btn.complete', 'Done')}</Button>}
                                                <Button danger block icon={<CloseCircleOutlined />} onClick={(e) => {e.stopPropagation(); handleChangeStatus(item.id, 'CANCELLED')}}>{t('btn.cancel', 'Cancel')}</Button>
                                            </div>
                                        )}
                                    </Card>
                                </List.Item>
                            )}
                        />
                    </div>
                )}
            </Card>
            
            <TransactionDetailModal open={!!detailTransactionId} onClose={() => setDetailTransactionId(null)} transactionId={detailTransactionId} />
        </div>
    );
};

export default OrderPage;