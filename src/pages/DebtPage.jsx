/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable no-unused-vars */
import { useEffect, useState, useMemo } from 'react';
import { 
    Card, Table, Tag, Button, Modal, Form, InputNumber, Input, 
    message, Typography, Grid, theme, Row, Col, Statistic, Select, Tooltip, Empty, Tabs, Descriptions, Avatar 
} from 'antd';
import { 
    DollarOutlined, ReloadOutlined, BankOutlined, WalletOutlined, 
    ArrowUpOutlined, ArrowDownOutlined,
    UserOutlined, ShopOutlined, SearchOutlined, PhoneOutlined, MailOutlined,
    EnvironmentOutlined, FileTextOutlined, CheckCircleOutlined, EyeOutlined
} from '@ant-design/icons';
import axios from 'axios';
import { getPartners } from '../services/partnerService';
import { getTransactionsByPartner } from '../services/transactionService';
import { APP_THEME } from '../config/themeConfig'; 
import { useTranslation } from 'react-i18next';

// 👇 IMPORT MODAL CHI TIẾT ĐƠN HÀNG (Đảm bảo đường dẫn đúng)
import TransactionDetailModal from '../components/transaction/TransactionDetailModal';

const { Title, Text } = Typography;
const { useBreakpoint } = Grid;
const { Option } = Select;

const DebtPage = () => {
    const { t, i18n } = useTranslation();
    const { token } = theme.useToken();
    const screens = useBreakpoint(); 
    
    // --- STATE ---
    const [partners, setPartners] = useState([]);
    const [loading, setLoading] = useState(false);
    
    const [filterType, setFilterType] = useState('ALL'); 
    const [searchText, setSearchText] = useState('');

    // Modal Payment
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    
    // Modal Partner Detail
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
    const [selectedPartner, setSelectedPartner] = useState(null);
    
    // Modal Transaction Detail (Chi tiết đơn hàng)
    const [isTransactionDetailOpen, setIsTransactionDetailOpen] = useState(false);
    const [selectedTransactionId, setSelectedTransactionId] = useState(null);

    const [partnerTransactions, setPartnerTransactions] = useState([]);
    const [loadingHistory, setLoadingHistory] = useState(false);

    const [form] = Form.useForm();
    const API_PAYMENT = 'https://localhost:7261/api/Payments'; 
    const EXCHANGE_RATE = 25000; 

    // --- UTILS ---
    const formatMoney = (amount) => {
        if (!amount) amount = 0;
        if (i18n.language === 'en') {
            return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount / EXCHANGE_RATE);
        }
        return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
    };

    // --- LOAD DATA ---
    const loadData = async () => {
        setLoading(true);
        try {
            const data = await getPartners();
            const formattedData = data.map(item => ({
                ...item,
                debtAmount: item.debtAmount || item.DebtAmount || 0
            }));
            formattedData.sort((a, b) => b.debtAmount - a.debtAmount);
            setPartners(formattedData);
        } catch {
            message.error(t('debt.msg.load_error', 'Failed to load partners data'));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { loadData(); }, []);

    // --- FETCH HISTORY ---
    const fetchPartnerHistory = async (partnerId) => {
        setLoadingHistory(true);
        setPartnerTransactions([]); 
        try {
            const data = await getTransactionsByPartner(partnerId);
            const list = Array.isArray(data) ? data : (data.items || []);
            setPartnerTransactions(list);
        } catch (e) {
            console.error(e);
            message.error(t('common.error_load_history', 'Failed to load transaction history'));
        } finally {
            setLoadingHistory(false);
        }
    };

    // --- STATS ---
    const stats = useMemo(() => {
        const receivables = partners.filter(p => p.type === 'CUSTOMER').reduce((acc, curr) => acc + curr.debtAmount, 0);
        const payables = partners.filter(p => p.type === 'SUPPLIER').reduce((acc, curr) => acc + curr.debtAmount, 0);
        return { receivables, payables };
    }, [partners]);

    // --- FILTER ---
    const filteredPartners = useMemo(() => {
        return partners.filter(p => {
            const matchType = filterType === 'ALL' || p.type === filterType;
            const matchSearch = p.name.toLowerCase().includes(searchText.toLowerCase()) || 
                                (p.phone && p.phone.includes(searchText));
            return matchType && matchSearch;
        });
    }, [partners, filterType, searchText]);

    // --- HANDLERS ---
    const handleOpenPayment = (e, partner) => {
        e.stopPropagation(); 
        setSelectedPartner(partner);
        form.resetFields();
        setIsPaymentModalOpen(true);
    };

    const handleOpenDetail = (partner) => {
        setSelectedPartner(partner);
        setIsDetailModalOpen(true);
        fetchPartnerHistory(partner.id); 
    };

    // 🔥 MỞ MODAL CHI TIẾT ĐƠN HÀNG
    const handleViewTransaction = (transactionId) => {
        setSelectedTransactionId(transactionId);
        setIsTransactionDetailOpen(true);
    };

    const handlePaymentSubmit = async (values) => {
        try {
            const token = localStorage.getItem('token');
            let finalAmount = values.amount;
            if (i18n.language === 'en') finalAmount = values.amount * EXCHANGE_RATE;

            await axios.post(API_PAYMENT, {
                amount: finalAmount,
                note: values.note,
                partnerId: selectedPartner.id,
                type: selectedPartner.type === 'CUSTOMER' ? 'RECEIPT' : 'PAYMENT'
            }, { headers: { Authorization: `Bearer ${token}` } });

            message.success(t('debt.msg.payment_success', 'Payment successful!'));
            setIsPaymentModalOpen(false);
            loadData(); 
        } catch (error) {
            message.error(t('debt.msg.payment_error', 'Payment failed: ') + (error.response?.data || error.message));
        }
    };

    // --- HISTORY TABLE COLUMNS ---
    const historyColumns = [
        { 
            title: t('transaction.col.code', 'Code'),
            dataIndex: 'code', 
            render: (code, record) => (
                <Tag 
                    color="blue" 
                    style={{ cursor: 'pointer' }} 
                    onClick={() => handleViewTransaction(record.id)} // 🔥 Click vào mã -> Mở chi tiết
                >
                    {code} <EyeOutlined />
                </Tag> 
            )
        },
        { 
            title: t('transaction.col.date', 'Date'), 
            dataIndex: 'transactionDate', 
            render: (d) => d ? new Date(d).toLocaleDateString(i18n.language === 'en' ? 'en-US' : 'vi-VN') : '-'
        },
        { 
            title: t('transaction.col.type', 'Type'), 
            dataIndex: 'type', 
            render: type => (
                <Tag color={type === 'IMPORT' ? 'orange' : 'green'}>
                    {type === 'IMPORT' 
                        ? t('transaction.type.import', 'IMPORT') 
                        : t('transaction.type.export', 'EXPORT')}
                </Tag>
            ) 
        },
        { 
            title: t('transaction.col.total', 'Total Amount'), 
            dataIndex: 'totalAmount', 
            align: 'right', 
            render: v => <b>{formatMoney(v)}</b> 
        },
        { 
            title: t('common.status', 'Status'), 
            dataIndex: 'status',
            align: 'center', 
            render: () => <CheckCircleOutlined className="text-green-500" /> 
        }
    ];

    // --- MAIN TABLE COLUMNS ---
    const columns = [
        {
            title: t('debt.table.partner', 'Partner'),
            dataIndex: 'name',
            fixed: screens.md ? 'left' : false,
            width: 280,
            render: (text, r) => (
                <div className="flex items-center gap-3">
                    <Avatar 
                        size={40} 
                        style={{ backgroundColor: r.type === 'CUSTOMER' ? '#87d068' : '#1890ff' }}
                        icon={r.type === 'CUSTOMER' ? <UserOutlined /> : <ShopOutlined />} 
                    />
                    <div style={{ minWidth: 0 }}>
                        <div className="font-bold text-gray-800 dark:text-gray-100 truncate" title={text}>{text}</div>
                        <div className="text-xs text-gray-500 flex items-center gap-1">
                            <PhoneOutlined /> {r.phone || '---'}
                        </div>
                    </div>
                </div>
            )
        },
        {
            title: t('debt.table.type', 'Type'),
            dataIndex: 'type',
            align: 'center',
            width: 120,
            render: type => (
                <Tag color={type === 'CUSTOMER' ? 'success' : 'geekblue'} className="rounded-full px-3">
                    {type === 'CUSTOMER' 
                        ? t('partner.type.customer', 'Customer') 
                        : t('partner.type.supplier', 'Supplier')}
                </Tag>
            )
        },
        {
            title: t('debt.table.debt_amount', 'Debt Amount'),
            dataIndex: 'debtAmount',
            align: 'right',
            width: 180,
            sorter: (a, b) => a.debtAmount - b.debtAmount,
            render: v => (
                <span className={`font-bold text-base ${v > 0 ? 'text-red-600' : 'text-green-600'}`}>
                    {formatMoney(v)}
                </span>
            )
        },
        {
            title: t('debt.table.action', 'Action'),
            align: 'center',
            fixed: screens.md ? 'right' : false,
            width: 100,
            render: (_, record) => (
                <Tooltip title={t('debt.btn.payment', 'Payment')}>
                    <Button
                        type="primary"
                        shape="circle"
                        className={record.type === 'CUSTOMER' ? 'bg-green-600' : 'bg-orange-500'}
                        icon={<DollarOutlined />}
                        disabled={record.debtAmount <= 0} 
                        onClick={(e) => handleOpenPayment(e, record)}
                    />
                </Tooltip>
            )
        }
    ];

    return (
        <div className="p-4 md:p-6 bg-[#f0f2f5] dark:bg-[#141414] min-h-screen transition-colors duration-300">
            
            {/* 1. STATS DASHBOARD */}
            <Row gutter={[16, 16]} className="mb-6">
                <Col xs={24} md={12}>
                    <Card bordered={false} className="shadow-sm bg-green-50 dark:bg-green-900/10 border-l-4 border-green-500">
                        <Statistic 
                            title={<span className="text-green-700 dark:text-green-400 font-bold uppercase"><ArrowDownOutlined /> {t('debt.stats.receivables', 'Receivables (To Collect)')}</span>}
                            value={stats.receivables}
                            formatter={val => formatMoney(val)}
                            valueStyle={{ color: '#16a34a', fontWeight: 'bold', fontSize: 28 }}
                        />
                    </Card>
                </Col>
                <Col xs={24} md={12}>
                    <Card bordered={false} className="shadow-sm bg-orange-50 dark:bg-orange-900/10 border-l-4 border-orange-500">
                        <Statistic 
                            title={<span className="text-orange-700 dark:text-orange-400 font-bold uppercase"><ArrowUpOutlined /> {t('debt.stats.payables', 'Payables (To Pay)')}</span>}
                            value={stats.payables}
                            formatter={val => formatMoney(val)}
                            valueStyle={{ color: '#ea580c', fontWeight: 'bold', fontSize: 28 }}
                        />
                    </Card>
                </Col>
            </Row>

            {/* 2. MAIN TABLE */}
            <Card className="shadow-md dark:bg-[#1f1f1f] dark:border-gray-800" bodyStyle={{ padding: 0 }}>
                {/* Toolbar */}
                <div className="p-5 border-b border-gray-100 dark:border-gray-800 flex flex-wrap gap-4 justify-between items-center">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg text-blue-600"><WalletOutlined style={{ fontSize: 24 }} /></div>
                        <div>
                            <Title level={4} className="!mb-0 !text-gray-800 dark:!text-white">
                                {t('debt.title', 'Debt Management')}
                            </Title>
                        </div>
                    </div>
                    <div className="flex flex-wrap gap-2 w-full md:w-auto">
                        <Input 
                            prefix={<SearchOutlined />} 
                            placeholder={t('common.search_placeholder', 'Search name, phone...')} 
                            className="w-full md:w-56"
                            value={searchText}
                            onChange={e => setSearchText(e.target.value)}
                            allowClear
                        />
                        <Select defaultValue="ALL" className="w-full md:w-32" onChange={setFilterType}>
                            <Option value="ALL">{t('common.all', 'All')}</Option>
                            <Option value="CUSTOMER">{t('partner.type.customer', 'Customer')}</Option>
                            <Option value="SUPPLIER">{t('partner.type.supplier', 'Supplier')}</Option>
                        </Select>
                        <Button icon={<ReloadOutlined />} onClick={loadData} />
                    </div>
                </div>

                <Table
                    dataSource={filteredPartners}
                    columns={columns}
                    rowKey="id"
                    loading={loading}
                    pagination={{ pageSize: 8 }}
                    scroll={{ x: 800 }}
                    onRow={(record) => ({
                        onClick: () => handleOpenDetail(record),
                        style: { cursor: 'pointer' }
                    })}
                    rowClassName="hover:bg-blue-50 dark:hover:bg-white/5 transition-colors"
                />
            </Card>

            {/* --- MODAL 1: PAYMENT --- */}
            <Modal
                title={null}
                open={isPaymentModalOpen}
                onCancel={() => setIsPaymentModalOpen(false)}
                footer={null}
                centered
                width={420}
            >
                <div className="text-center pt-4">
                    <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-3">
                        <DollarOutlined style={{ fontSize: 28 }} />
                    </div>
                    <h3 className="text-xl font-bold mb-1">
                        {selectedPartner?.type === 'CUSTOMER' 
                            ? t('debt.btn.collect', 'Collect Money') 
                            : t('debt.btn.pay', 'Pay Money')}
                    </h3>
                    <p className="text-gray-500 mb-6">{selectedPartner?.name}</p>
                    
                    <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg mb-4 border border-dashed border-gray-300">
                        <div className="text-xs text-gray-400 uppercase">{t('debt.modal.current_debt', 'Current Debt')}</div>
                        <div className="text-2xl font-bold text-red-500">{formatMoney(selectedPartner?.debtAmount)}</div>
                    </div>

                    <Form form={form} layout="vertical" onFinish={handlePaymentSubmit}>
                        <Form.Item name="amount" label={t('debt.modal.label_amount', 'Amount')} rules={[{ required: true }]}>
                            <InputNumber 
                                style={{ width: '100%' }} size="large" 
                                prefix={i18n.language === 'en' ? '$' : '₫'}
                                formatter={v => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                                parser={v => v.replace(/\$\s?|(,*)/g, '')}
                            />
                        </Form.Item>
                        <Form.Item name="note" label={t('debt.modal.label_note', 'Note')}>
                            <Input.TextArea rows={2} />
                        </Form.Item>
                        <Button type="primary" htmlType="submit" block size="large" className="bg-blue-600 h-12 font-bold">
                            {t('btn.confirm', 'Confirm Payment')}
                        </Button>
                    </Form>
                </div>
            </Modal>

            {/* --- MODAL 2: PARTNER DETAIL & HISTORY --- */}
            <Modal
                title={null}
                open={isDetailModalOpen}
                onCancel={() => setIsDetailModalOpen(false)}
                footer={null}
                width={800}
                centered
                bodyStyle={{ padding: 0 }}
            >
                {selectedPartner && (
                    <div className="overflow-hidden rounded-lg">
                        <div className="bg-gradient-to-r from-blue-600 to-cyan-500 h-28 relative">
                            <Button 
                                type="text" 
                                icon={<div className="text-white text-lg">✕</div>} 
                                onClick={() => setIsDetailModalOpen(false)}
                                className="absolute right-2 top-2 hover:bg-white/20"
                            />
                        </div>
                        
                        <div className="px-6 relative">
                            <div className="flex flex-col md:flex-row items-center md:items-end -mt-10 mb-4 gap-4">
                                <Avatar 
                                    size={100} 
                                    className="border-4 border-white dark:border-[#1f1f1f] shadow-md bg-white text-blue-600"
                                    icon={<UserOutlined />}
                                    src={selectedPartner.avatar}
                                />
                                <div className="text-center md:text-left flex-1">
                                    <h2 className="text-2xl font-bold m-0">{selectedPartner.name}</h2>
                                    <Tag color="blue" className="mt-1">
                                        {selectedPartner.type === 'CUSTOMER' 
                                            ? t('partner.type.customer', 'Customer') 
                                            : t('partner.type.supplier', 'Supplier')}
                                    </Tag>
                                </div>
                                <div className="text-right">
                                    <div className="text-xs text-gray-500 uppercase">{t('debt.modal.current_debt', 'Current Debt')}</div>
                                    <div className="text-2xl font-bold text-red-600">{formatMoney(selectedPartner.debtAmount)}</div>
                                </div>
                            </div>

                            <Tabs defaultActiveKey="1" items={[
                                {
                                    key: '1',
                                    label: <span><UserOutlined /> {t('common.info', 'Info')}</span>,
                                    children: (
                                        <div className="py-4">
                                            <Descriptions bordered column={{ xs: 1, sm: 2 }}>
                                                <Descriptions.Item label={<span className="text-gray-500"><PhoneOutlined /> {t('partner.col.phone', 'Phone')}</span>}>
                                                    <b>{selectedPartner.phone || '---'}</b>
                                                </Descriptions.Item>
                                                <Descriptions.Item label={<span className="text-gray-500"><MailOutlined /> Email</span>}>
                                                    {selectedPartner.email || '---'}
                                                </Descriptions.Item>
                                                <Descriptions.Item span={2} label={<span className="text-gray-500"><EnvironmentOutlined /> {t('partner.col.address', 'Address')}</span>}>
                                                    {selectedPartner.address || '---'}
                                                </Descriptions.Item>
                                            </Descriptions>
                                        </div>
                                    )
                                },
                                {
                                    key: '2',
                                    label: <span><FileTextOutlined /> {t('debt.tab.history', 'Transaction History')}</span>,
                                    children: (
                                        <div className="py-2">
                                            <Table 
                                                dataSource={partnerTransactions}
                                                loading={loadingHistory}
                                                rowKey="id"
                                                size="small"
                                                pagination={{ pageSize: 5 }}
                                                columns={historyColumns}
                                                locale={{ emptyText: <Empty description={t('common.no_data', 'No transactions yet')} image={Empty.PRESENTED_IMAGE_SIMPLE} /> }}
                                            />
                                        </div>
                                    )
                                }
                            ]} />
                        </div>
                    </div>
                )}
            </Modal>

            {/* 🔥 MODAL 3: CHI TIẾT ĐƠN HÀNG (Transaction Detail) */}
            <TransactionDetailModal 
                open={isTransactionDetailOpen} 
                onClose={() => setIsTransactionDetailOpen(false)} 
                transactionId={selectedTransactionId} 
            />
        </div>
    );
};

export default DebtPage;