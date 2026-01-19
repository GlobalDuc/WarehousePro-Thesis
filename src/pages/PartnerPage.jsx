/* eslint-disable no-unused-vars */
/* eslint-disable react-hooks/exhaustive-deps */
import { useEffect, useState, useMemo } from 'react';
import { 
    Card, Table, Button, Modal, Form, Input, Select, Tag, message, 
    Popconfirm, Space, Typography, Grid, theme, Row, Col, Statistic, 
    Avatar, Radio, Tooltip, List, Empty
} from 'antd';
import { 
    PlusOutlined, EditOutlined, DeleteOutlined, 
    ReloadOutlined, UserOutlined, ShopOutlined, 
    PhoneOutlined, MailOutlined, SearchOutlined,
    TeamOutlined, EnvironmentOutlined
} from '@ant-design/icons';
import { getPartners, createPartner, updatePartner, deletePartner } from '../services/partnerService';
import { useTranslation } from 'react-i18next';

const { Option } = Select;
const { Title, Text } = Typography;
const { useBreakpoint } = Grid;

const PartnerPage = () => {
    const { t } = useTranslation();
    const { token } = theme.useToken();
    const screens = useBreakpoint(); // Hook để check kích thước màn hình
    const [form] = Form.useForm();

    // --- STATE ---
    const [partners, setPartners] = useState([]);
    const [loading, setLoading] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingPartner, setEditingPartner] = useState(null);
    
    // Filter State
    const [searchText, setSearchText] = useState('');
    const [filterType, setFilterType] = useState('ALL');

    // --- LOAD DATA ---
    const loadData = async () => {
        setLoading(true);
        try {
            const data = await getPartners();
            setPartners(data.sort((a, b) => b.id - a.id));
        } catch { 
            message.error(t('partner.msg.error')); 
        } finally { 
            setLoading(false); 
        }
    };

    useEffect(() => { loadData(); }, []);

    // --- LOGIC LỌC & TÌM KIẾM ---
    const filteredPartners = useMemo(() => {
        return partners.filter(item => {
            const matchType = filterType === 'ALL' || item.type === filterType;
            const lowerText = searchText.toLowerCase();
            const matchSearch = 
                item.name?.toLowerCase().includes(lowerText) || 
                item.phone?.includes(lowerText) ||
                item.email?.toLowerCase().includes(lowerText);
            
            return matchType && matchSearch;
        });
    }, [partners, filterType, searchText]);

    // --- LOGIC THỐNG KÊ ---
    const stats = useMemo(() => {
        return {
            total: partners.length,
            customers: partners.filter(p => p.type === 'CUSTOMER').length,
            suppliers: partners.filter(p => p.type === 'SUPPLIER').length,
        };
    }, [partners]);

    // --- CRUD HANDLERS ---
    const handleSave = async (values) => {
        try {
            if (editingPartner) {
                await updatePartner(editingPartner.id, values);
                message.success(t('partner.msg.update_success'));
            } else {
                await createPartner(values);
                message.success(t('partner.msg.create_success'));
            }
            setIsModalOpen(false);
            loadData();
        } catch { 
            message.error(t('partner.msg.error')); 
        }
    };

    const handleDelete = async (id) => {
        try {
            await deletePartner(id);
            message.success(t('partner.msg.delete_success'));
            loadData();
        } catch { 
            message.error(t('partner.msg.delete_failed')); 
        }
    };

    const openModal = (record = null) => {
        setEditingPartner(record);
        form.resetFields();
        if (record) form.setFieldsValue(record);
        else form.setFieldsValue({ type: 'CUSTOMER' });
        setIsModalOpen(true);
    };

    // --- RENDER HELPERS ---
    const getAvatarColor = (type) => type === 'CUSTOMER' ? '#52c41a' : '#1890ff';
    const getAvatarIcon = (type) => type === 'CUSTOMER' ? <UserOutlined /> : <ShopOutlined />;

    // --- TABLE COLUMNS (PC VIEW) ---
    const columns = [
        { 
            title: t('partner.table.name', 'Partner Info'), 
            dataIndex: 'name', 
            fixed: 'left',
            width: 250,
            render: (text, r) => (
                <div className="flex items-center gap-3">
                    <Avatar 
                        size={40} 
                        style={{ backgroundColor: getAvatarColor(r.type) }} 
                        icon={getAvatarIcon(r.type)} 
                    />
                    <div style={{ minWidth: 0 }}>
                        <div className="font-bold text-gray-800 dark:text-gray-100 truncate" title={text}>{text}</div>
                    </div>
                </div>
            ) 
        },
        {
            title: t('partner.table.type', 'Type'),
            dataIndex: 'type',
            align: 'center',
            width: 120,
            render: type => (
                <Tag color={type === 'SUPPLIER' ? 'geekblue' : 'success'} className="rounded-full px-2 min-w-[80px] text-center">
                    {type === 'SUPPLIER' ? t('partner.type.supplier') : t('partner.type.customer')}
                </Tag>
            )
        },
        { 
            title: t('partner.table.contact', 'Contact'), 
            dataIndex: 'phone',
            width: 240,
            render: (phone, r) => (
                <div className="flex flex-col text-sm gap-1">
                    {phone && (
                        <Text copyable={{ text: phone }} className="text-gray-600 dark:text-gray-300 whitespace-nowrap">
                            <PhoneOutlined className="mr-2 text-blue-500" /> {phone}
                        </Text>
                    )}
                    {r.email && (
                        <Text copyable={{ text: r.email }} className="text-gray-500 dark:text-gray-400 text-xs truncate max-w-[200px] block">
                            <MailOutlined className="mr-2" /> {r.email}
                        </Text>
                    )}
                </div>
            ) 
        },
        { 
            title: t('partner.table.address', 'Address'), 
            dataIndex: 'address',
            ellipsis: true,
            width: 250,
            render: (addr) => addr ? (
                <span className="text-gray-600 dark:text-gray-400" title={addr}>
                    <EnvironmentOutlined className="mr-1" /> {addr}
                </span>
            ) : <span className="text-gray-300 italic">---</span>
        },
        {
            title: t('partner.table.action', 'Action'),
            align: 'center',
            width: 100,
            fixed: 'right',
            render: (_, record) => (
                <Space>
                    <Tooltip title={t('btn.edit')}>
                        <Button type="text" icon={<EditOutlined />} className="text-blue-600 hover:bg-blue-50" onClick={() => openModal(record)} />
                    </Tooltip>
                    <Popconfirm 
                        title={t('partner.confirm_delete.title')}
                        onConfirm={() => handleDelete(record.id)}
                        okButtonProps={{ danger: true }}
                        placement="left"
                    >
                        <Tooltip title={t('btn.delete')}>
                            <Button type="text" danger icon={<DeleteOutlined />} className="hover:bg-red-50" />
                        </Tooltip>
                    </Popconfirm>
                </Space>
            )
        }
    ];

    return (
        <div className="p-3 md:p-6 bg-[#f0f2f5] dark:bg-[#141414] min-h-screen transition-colors duration-300">
            
            {/* 1. DASHBOARD STATS */}
            <Row gutter={[12, 12]} className="mb-4 md:mb-6">
                <Col xs={24} sm={8}>
                    <Card bordered={false} className="shadow-sm border-l-4 border-purple-500 hover:shadow-md transition-all h-full">
                        <Statistic 
                            title={t('common.total', 'Total Partners')} 
                            value={stats.total} 
                            prefix={<TeamOutlined />} 
                        />
                    </Card>
                </Col>
                <Col xs={12} sm={8}>
                    <Card bordered={false} className="shadow-sm border-l-4 border-green-500 hover:shadow-md transition-all h-full">
                        <Statistic 
                            title={t('partner.type.customer', 'Customers')} 
                            value={stats.customers} 
                            prefix={<UserOutlined />} 
                            valueStyle={{ color: '#3f8600' }} 
                        />
                    </Card>
                </Col>
                <Col xs={12} sm={8}>
                    <Card bordered={false} className="shadow-sm border-l-4 border-blue-500 hover:shadow-md transition-all h-full">
                        <Statistic 
                            title={t('partner.type.supplier', 'Suppliers')} 
                            value={stats.suppliers} 
                            prefix={<ShopOutlined />} 
                            valueStyle={{ color: '#1890ff' }} 
                        />
                    </Card>
                </Col>
            </Row>

            {/* 2. MAIN CARD */}
            <Card 
                className="shadow-md dark:bg-[#1f1f1f] dark:border-gray-800 rounded-lg overflow-hidden"
                bodyStyle={{ padding: '0px' }}
            >
                {/* TOOLBAR */}
                <div className="p-4 border-b border-gray-100 dark:border-gray-800 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                    <div className="flex items-center gap-2">
                        <Title level={4} className="!mb-0 !text-gray-800 dark:!text-white whitespace-nowrap">
                            🤝 {t('partner.title')}
                        </Title>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto items-stretch sm:items-center">
                        {/* Search & Filter */}
                        <Input 
                            prefix={<SearchOutlined className="text-gray-400" />} 
                            placeholder={t('common.search_placeholder', 'Search...')} 
                            className="w-full sm:w-64"
                            value={searchText}
                            onChange={e => setSearchText(e.target.value)}
                            allowClear
                        />
                        
                        {/* PC Radio */}
                        <Radio.Group 
                            value={filterType} 
                            onChange={e => setFilterType(e.target.value)}
                            buttonStyle="solid"
                            className="hidden md:flex flex-shrink-0"
                        >
                            <Radio.Button value="ALL">{t('common.all')}</Radio.Button>
                            <Radio.Button value="CUSTOMER">{t('partner.type.customer')}</Radio.Button>
                            <Radio.Button value="SUPPLIER">{t('partner.type.supplier')}</Radio.Button>
                        </Radio.Group>

                        {/* Mobile Select */}
                        <Select 
                            value={filterType} 
                            onChange={setFilterType} 
                            className="w-full sm:w-40 md:hidden"
                        >
                            <Option value="ALL">{t('common.all')}</Option>
                            <Option value="CUSTOMER">{t('partner.type.customer')}</Option>
                            <Option value="SUPPLIER">{t('partner.type.supplier')}</Option>
                        </Select>

                        <div className="flex gap-2">
                            <Button type="primary" icon={<PlusOutlined />} onClick={() => openModal()} className="flex-1 sm:flex-none">
                                {t('partner.btn_add')}
                            </Button>
                            <Button icon={<ReloadOutlined />} onClick={loadData} className="flex-none" />
                        </div>
                    </div>
                </div>

                {/* CONTENT: TABLE (PC) OR LIST (MOBILE/TABLET) */}
                {screens.md ? (
                    <Table 
                        dataSource={filteredPartners} 
                        columns={columns} 
                        loading={loading} 
                        rowKey="id" 
                        pagination={{ pageSize: 8, showSizeChanger: false }}
                        rowClassName="dark:hover:bg-[#2a2a2a] align-middle"
                        scroll={{ x: 1000 }} 
                    />
                ) : (
                    // MOBILE LIST VIEW
                    <div className="bg-gray-50 dark:bg-[#111] min-h-[300px]">
                        <List
                            dataSource={filteredPartners}
                            loading={loading}
                            locale={{ emptyText: <Empty description={t('common.no_data')} image={Empty.PRESENTED_IMAGE_SIMPLE} /> }}
                            className="p-3"
                            grid={{ gutter: 16, column: 1 }}
                            renderItem={item => (
                                <List.Item>
                                    <Card 
                                        className="shadow-sm border-0 rounded-xl overflow-hidden hover:shadow-md transition-shadow"
                                        bodyStyle={{ padding: '16px' }}
                                        actions={[
                                            <Button type="text" className="w-full h-full text-blue-600" icon={<EditOutlined />} onClick={() => openModal(item)} key="edit">{t('btn.edit')}</Button>,
                                            <Popconfirm title={t('partner.confirm_delete.title')} onConfirm={() => handleDelete(item.id)} key="del" placement="topRight">
                                                <Button type="text" danger className="w-full h-full" icon={<DeleteOutlined />}>{t('btn.delete')}</Button>
                                            </Popconfirm>
                                        ]}
                                    >
                                        <div className="flex justify-between items-start mb-3">
                                            <div className="flex items-center gap-3 w-full overflow-hidden">
                                                <Avatar size={48} style={{ backgroundColor: getAvatarColor(item.type) }} icon={getAvatarIcon(item.type)} className="flex-shrink-0" />
                                                <div className="min-w-0 flex-1">
                                                    <div className="font-bold text-lg text-gray-800 dark:text-white truncate">{item.name}</div>
                                                    <Tag color={item.type === 'SUPPLIER' ? 'geekblue' : 'success'} className="mt-1 border-0">
                                                        {item.type === 'SUPPLIER' ? t('partner.type.supplier') : t('partner.type.customer')}
                                                    </Tag>
                                                </div>
                                            </div>
                                        </div>
                                        
                                        <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-[#1f1f1f] p-3 rounded-lg">
                                            {item.phone && <div className="flex items-center gap-2"><PhoneOutlined className="text-blue-500"/> <span className="font-medium">{item.phone}</span></div>}
                                            {item.email && <div className="flex items-center gap-2 truncate"><MailOutlined /> {item.email}</div>}
                                            {item.address && <div className="flex items-start gap-2"><EnvironmentOutlined className="mt-1"/> <span className="break-words">{item.address}</span></div>}
                                        </div>
                                    </Card>
                                </List.Item>
                            )}
                        />
                    </div>
                )}
            </Card>

            {/* MODAL FORM */}
            <Modal
                title={editingPartner ? `✏️ ${t('partner.modal.title_edit')}` : `➕ ${t('partner.modal.title_add')}`}
                open={isModalOpen}
                onCancel={() => setIsModalOpen(false)}
                footer={null}
                centered
                width={screens.md ? 600 : '95%'}
                style={{ maxWidth: '100%', paddingBottom: 0 }}
                bodyStyle={{ maxHeight: '80vh', overflowY: 'auto' }}
                className="rounded-xl"
            >
                <Form form={form} layout="vertical" onFinish={handleSave} className="mt-4">
                    <Form.Item 
                        label={t('partner.modal.label_name')} 
                        name="name" 
                        rules={[{ required: true, message: t('partner.msg.req_name') }]}
                    >
                        <Input size="large" prefix={<UserOutlined className="text-gray-400" />} placeholder="e.g. Nguyen Van A" />
                    </Form.Item>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <Form.Item label={t('partner.modal.label_type')} name="type" initialValue="CUSTOMER">
                            <Select size="large" className="w-full">
                                <Option value="CUSTOMER"><span className="text-green-600 font-medium">Customer</span></Option>
                                <Option value="SUPPLIER"><span className="text-blue-600 font-medium">Supplier</span></Option>
                            </Select>
                        </Form.Item>
                        
                        <Form.Item 
                            label={t('partner.modal.label_phone')} 
                            name="phone"
                            rules={[{ pattern: /^[0-9]{10,11}$/, message: t('partner.msg.invalid_phone') }]}
                        >
                            <Input size="large" prefix={<PhoneOutlined className="text-gray-400" />} className="w-full" />
                        </Form.Item>
                    </div>

                    <Form.Item label={t('partner.modal.label_email')} name="email" rules={[{ type: 'email' }]}>
                        <Input size="large" prefix={<MailOutlined className="text-gray-400" />} />
                    </Form.Item>
                    
                    <Form.Item label={t('partner.modal.label_addr')} name="address">
                        <Input.TextArea rows={2} placeholder="Full address..." />
                    </Form.Item>
                    
                    <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-100 dark:border-gray-700 sticky bottom-0 bg-white dark:bg-[#1f1f1f] z-10">
                        <Button size="large" onClick={() => setIsModalOpen(false)} className="rounded-lg">{t('btn.cancel')}</Button>
                        <Button type="primary" htmlType="submit" size="large" className="rounded-lg">
                            {editingPartner ? t('partner.modal.btn_save') : t('partner.modal.btn_create')}
                        </Button>
                    </div>
                </Form>
            </Modal>
        </div>
    );
};

export default PartnerPage;