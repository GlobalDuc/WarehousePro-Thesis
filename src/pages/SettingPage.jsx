/* eslint-disable react-hooks/exhaustive-deps */
import { useEffect, useState, useMemo } from 'react';
import { 
    Card, Table, Switch, Tag, Typography, message, Button, Modal, Form, 
    Input, Select, Popconfirm, Space, Grid, Avatar, Row, Col, Statistic, Tooltip, Empty, List 
} from 'antd';
import { 
    UserAddOutlined, EditOutlined, DeleteOutlined, 
    ReloadOutlined, UserOutlined, LockOutlined, MailOutlined, 
    SettingOutlined, SearchOutlined, SafetyCertificateOutlined, TeamOutlined
} from '@ant-design/icons';
import { getUsers, toggleUserAlert, createUser, updateUser, deleteUser } from '../services/userService';
import { useTranslation } from 'react-i18next';

const { Title, Text } = Typography;
const { Option } = Select;
const { useBreakpoint } = Grid;

const SettingPage = () => {
    const { t } = useTranslation(); 
    const screens = useBreakpoint();
    const [users, setUsers] = useState([]);
    const [filteredUsers, setFilteredUsers] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchText, setSearchText] = useState('');

    // State cho Modal
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingUser, setEditingUser] = useState(null);
    const [form] = Form.useForm();

    // 1. Load danh sách
    const loadData = async () => {
        setLoading(true);
        try {
            const data = await getUsers();
            setUsers(data);
            setFilteredUsers(data); // Init filtered list
        } catch (error) {
            message.error(t('settings.msg.load_error') + error.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { loadData(); }, []);

    // --- SEARCH LOGIC ---
    useEffect(() => {
        const lowerSearch = searchText.toLowerCase();
        const results = users.filter(u => 
            u.fullName?.toLowerCase().includes(lowerSearch) || 
            u.username?.toLowerCase().includes(lowerSearch) ||
            u.email?.toLowerCase().includes(lowerSearch)
        );
        setFilteredUsers(results);
    }, [searchText, users]);

    // --- STATS LOGIC ---
    const stats = useMemo(() => {
        return {
            total: users.length,
            admin: users.filter(u => u.role === 'Admin').length,
            staff: users.filter(u => u.role !== 'Admin').length
        };
    }, [users]);

    // 2. Bật tắt nhanh thông báo
    const handleToggle = async (id) => {
        try {
            await toggleUserAlert(id);
            message.success(t('settings.msg.update_status_success', 'Updated status successfully'));
            loadData();
        } catch (error) {
            message.error(t('settings.msg.update_status_error') + error.message);
        }
    };

    // 3. Mở modal
    const openModal = (user = null) => {
        setEditingUser(user);
        form.resetFields();
        if (user) {
            form.setFieldsValue(user); 
        } else {
            form.setFieldsValue({ role: 'Staff', receiveStockAlert: false });
        }
        setIsModalOpen(true);
    };

    // 4. Lưu dữ liệu
    const handleSave = async (values) => {
        try {
            if (editingUser) {
                await updateUser(editingUser.id, values);
                message.success(t('settings.msg.update_success', 'User updated successfully'));
            } else {
                await createUser(values);
                message.success(t('settings.msg.create_success', 'User created successfully'));
            }
            setIsModalOpen(false);
            loadData();
        } catch (error) {
            message.error(error.response?.data || t('settings.msg.error', 'Operation failed'));
        }
    };

    // 5. Xóa nhân viên
    const handleDelete = async (id) => {
        try {
            await deleteUser(id);
            message.success(t('settings.msg.delete_success', 'User deleted successfully'));
            loadData();
        } catch (error) {
            message.error(error.response?.data || t('settings.msg.delete_error', 'Delete failed'));
        }
    };

    // --- HELPER: GET AVATAR COLOR ---
    const getAvatarColor = (role) => role === 'Admin' ? '#1890ff' : '#52c41a';

    // --- PC TABLE COLUMNS ---
    const columns = [
        { 
            title: t('settings.table.name', 'User Info'), 
            dataIndex: 'fullName', 
            fixed: screens.md ? 'left' : false,
            width: 250,
            render: (text, r) => (
                <div className="flex items-center gap-3">
                    <Avatar 
                        size={40} 
                        style={{ backgroundColor: getAvatarColor(r.role), verticalAlign: 'middle' }}
                    >
                        {r.fullName?.charAt(0).toUpperCase() || <UserOutlined />}
                    </Avatar>
                    <div style={{ minWidth: 0 }}>
                        <div className="font-bold text-gray-800 dark:text-gray-100 truncate" title={text}>{text}</div>
                        <div className="text-xs text-gray-400">@{r.username}</div>
                    </div>
                </div>
            ) 
        },
        {
            title: t('settings.table.role', 'Role'),
            dataIndex: 'role',
            align: 'center',
            width: 120,
            render: r => (
                <Tag color={r === 'Admin' ? 'geekblue' : 'green'} className="px-2 py-0.5 rounded-full font-semibold border-0">
                    {r.toUpperCase()}
                </Tag>
            )
        },
        { 
            title: t('settings.table.email', 'Email'), 
            dataIndex: 'email',
            width: 220,
            ellipsis: true,
            responsive: ['lg'],
            render: t => (
                <span className="text-gray-600 dark:text-gray-400 flex items-center gap-2">
                    <MailOutlined /> {t}
                </span>
            )
        },
        {
            title: t('settings.table.alert', 'Email Alert'),
            dataIndex: 'receiveStockAlert',
            align: 'center',
            width: 140,
            render: (checked, record) => (
                <Switch 
                    checked={checked} 
                    onChange={() => handleToggle(record.id)} 
                    checkedChildren={t('settings.modal.receive_mail', 'ON')}
                    unCheckedChildren={t('settings.modal.no_receive', 'OFF')}
                />
            )
        },
        {
            title: t('settings.table.action', 'Action'),
            align: 'center',
            width: 120,
            fixed: screens.md ? 'right' : false,
            render: (_, record) => (
                <Space>
                    <Tooltip title={t('btn.edit', 'Edit')}>
                        <Button
                            type="primary" ghost shape="circle" size="small"
                            icon={<EditOutlined />}
                            onClick={() => openModal(record)}
                        />
                    </Tooltip>
                    
                    <Popconfirm
                        title={t('settings.confirm_delete.title', 'Delete User?')}
                        description={t('settings.confirm_delete.desc', 'This action cannot be undone.')}
                        onConfirm={() => handleDelete(record.id)}
                        okText={t('btn.delete', 'Delete')}
                        cancelText={t('btn.cancel', 'Cancel')}
                        okButtonProps={{ danger: true }}
                        disabled={record.username === 'admin'}
                    >
                        <Tooltip title={t('btn.delete', 'Delete')}>
                            <Button 
                                type="primary" danger shape="circle" size="small"
                                icon={<DeleteOutlined />} 
                                disabled={record.username === 'admin'} 
                            />
                        </Tooltip>
                    </Popconfirm>
                </Space>
            )
        }
    ];

    return (
        <div className="p-4 md:p-6 bg-[#f0f2f5] dark:bg-[#141414] min-h-screen transition-colors duration-300">
            
            {/* 1. STATS DASHBOARD */}
            <Row gutter={[16, 16]} className="mb-6">
                <Col xs={24} sm={8}>
                    <Card bordered={false} className="shadow-sm border-l-4 border-blue-500">
                        <Statistic title={t('common.total_users', 'Total Users')} value={stats.total} prefix={<TeamOutlined />} />
                    </Card>
                </Col>
                <Col xs={12} sm={8}>
                    <Card bordered={false} className="shadow-sm border-l-4 border-geekblue-500">
                        <Statistic title={t('settings.role.admin', 'Administrators')} value={stats.admin} prefix={<SafetyCertificateOutlined />} valueStyle={{ color: '#1d39c4' }} />
                    </Card>
                </Col>
                <Col xs={12} sm={8}>
                    <Card bordered={false} className="shadow-sm border-l-4 border-green-500">
                        <Statistic title={t('settings.role.staff', 'Staff Members')} value={stats.staff} prefix={<UserOutlined />} valueStyle={{ color: '#389e0d' }} />
                    </Card>
                </Col>
            </Row>

            {/* 2. MAIN CARD */}
            <Card 
                className="shadow-md dark:bg-[#1f1f1f] dark:border-gray-800"
                bodyStyle={{ padding: '0px' }}
            >
                {/* Header Toolbar */}
                <div className="p-5 border-b border-gray-100 dark:border-gray-800 flex flex-wrap gap-4 justify-between items-center">
                    <div>
                        <Title level={4} className="!mb-0 !text-gray-800 dark:!text-white flex items-center gap-2">
                            <SettingOutlined /> {t('settings.title', 'User Management')}
                        </Title>
                    </div>
                    
                    <div className="flex flex-wrap gap-2 w-full md:w-auto">
                        <Input 
                            prefix={<SearchOutlined />} 
                            placeholder={t('common.search_placeholder', 'Search users...')} 
                            className="w-full md:w-56"
                            value={searchText}
                            onChange={e => setSearchText(e.target.value)}
                            allowClear
                        />
                        <Button icon={<ReloadOutlined />} onClick={loadData} />
                        <Button type="primary" icon={<UserAddOutlined />} onClick={() => openModal(null)}>
                            {t('btn.add_user', 'Add User')}
                        </Button>
                    </div>
                </div>

                {/* CONTENT: TABLE (PC) or GRID (MOBILE) */}
                {screens.md ? (
                    <Table
                        dataSource={filteredUsers}
                        columns={columns}
                        loading={loading}
                        rowKey="id"
                        pagination={{ pageSize: 8, showSizeChanger: false }}
                        rowClassName="dark:hover:bg-[#2a2a2a]"
                        locale={{ emptyText: <Empty description={t('common.no_data')} image={Empty.PRESENTED_IMAGE_SIMPLE} /> }}
                        size="middle"
                    />
                ) : (
                    // MOBILE GRID VIEW (PRO UI)
                    <div className="p-4 bg-gray-50 dark:bg-[#111]">
                        <List
                            grid={{ gutter: 16, column: 1 }}
                            dataSource={filteredUsers}
                            loading={loading}
                            renderItem={item => (
                                <List.Item>
                                    <Card className="shadow-sm border-0 rounded-xl overflow-hidden" bodyStyle={{ padding: '16px' }}>
                                        <div className="flex items-start justify-between mb-4">
                                            <div className="flex items-center gap-3">
                                                <Avatar size={48} style={{ backgroundColor: getAvatarColor(item.role), fontSize: 20 }}>
                                                    {item.fullName?.charAt(0).toUpperCase()}
                                                </Avatar>
                                                <div>
                                                    <div className="font-bold text-lg text-gray-800 dark:text-white">{item.fullName}</div>
                                                    <Tag color={item.role === 'Admin' ? 'geekblue' : 'green'} className="mt-1 border-0">
                                                        {item.role.toUpperCase()}
                                                    </Tag>
                                                </div>
                                            </div>
                                            <div className="flex gap-1">
                                                <Button 
                                                    type="text" icon={<EditOutlined />} 
                                                    className="text-blue-600 bg-blue-50 dark:bg-blue-900/20" 
                                                    onClick={() => openModal(item)} 
                                                />
                                                {item.username !== 'admin' && (
                                                    <Popconfirm
                                                        title={t('settings.confirm_delete.title', 'Delete?')}
                                                        onConfirm={() => handleDelete(item.id)}
                                                        okButtonProps={{ danger: true }}
                                                    >
                                                        <Button 
                                                            type="text" danger icon={<DeleteOutlined />} 
                                                            className="bg-red-50 dark:bg-red-900/20" 
                                                        />
                                                    </Popconfirm>
                                                )}
                                            </div>
                                        </div>
                                        
                                        <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400 mb-4">
                                            <div className="flex items-center gap-2">
                                                <UserOutlined /> <span className="font-mono bg-gray-100 dark:bg-gray-800 px-1 rounded">@{item.username}</span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <MailOutlined /> {item.email || <i>No email</i>}
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between border-t border-gray-100 dark:border-gray-800 pt-3 mt-3">
                                            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                                                {t('settings.table.alert', 'Email Alerts')}
                                            </span>
                                            <Switch 
                                                checked={item.receiveStockAlert} 
                                                onChange={() => handleToggle(item.id)} 
                                                size="small"
                                            />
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
                title={
                    <div className="flex items-center gap-2 text-xl">
                        {editingUser ? <EditOutlined className="text-blue-500" /> : <UserAddOutlined className="text-green-500" />}
                        {editingUser ? t('settings.modal.title_edit', 'Edit User') : t('settings.modal.title_add', 'Add User')}
                    </div>
                }
                open={isModalOpen}
                onCancel={() => setIsModalOpen(false)}
                footer={null}
                centered
                width={500}
                className="rounded-xl overflow-hidden"
            >
                <div className="p-2">
                    <Form form={form} layout="vertical" onFinish={handleSave} className="mt-2">
                        
                        {!editingUser && (
                            <Form.Item
                                label={t('settings.modal.username', 'Username')}
                                name="username"
                                rules={[{ required: true, message: t('common.required', 'Required!') }]}
                            >
                                <Input prefix={<UserOutlined className="text-gray-400" />} placeholder="e.g. staff01" size="large" />
                            </Form.Item>
                        )}

                        <Form.Item
                            label={editingUser ? t('settings.modal.password_new', 'New Password (Optional)') : t('settings.modal.password', 'Password')}
                            name="password"
                            rules={[{ required: !editingUser, message: t('common.required', 'Required!') }]}
                        >
                            <Input.Password prefix={<LockOutlined className="text-gray-400" />} placeholder="******" size="large" />
                        </Form.Item>

                        <Form.Item label={t('settings.modal.fullname', 'Full Name')} name="fullName" rules={[{ required: true }]}>
                            <Input placeholder="John Doe" size="large" />
                        </Form.Item>

                        <Form.Item label={t('settings.modal.email_alert', 'Email Address')} name="email" rules={[{ type: 'email' }]}>
                            <Input prefix={<MailOutlined className="text-gray-400" />} placeholder="email@example.com" size="large" />
                        </Form.Item>

                        <div className="flex gap-4">
                            <Form.Item label={t('settings.modal.role', 'Role')} name="role" style={{ flex: 1 }}>
                                <Select size="large">
                                    <Option value="Admin"><SafetyCertificateOutlined className="mr-2 text-blue-500" /> Admin</Option>
                                    <Option value="Staff"><UserOutlined className="mr-2 text-green-500" /> Staff</Option>
                                </Select>
                            </Form.Item>

                            <Form.Item label={t('settings.modal.config', 'Stock Alerts')} name="receiveStockAlert" valuePropName="checked" style={{ flex: 1 }}>
                                <div className="h-[40px] flex items-center">
                                    <Switch checkedChildren="ON" unCheckedChildren="OFF" />
                                </div>
                            </Form.Item>
                        </div>

                        <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-100 dark:border-gray-800">
                            <Button size="large" onClick={() => setIsModalOpen(false)} className="rounded-lg">{t('btn.cancel', 'Cancel')}</Button>
                            <Button type="primary" htmlType="submit" size="large" className="rounded-lg bg-blue-600 shadow-lg shadow-blue-500/30">
                                {editingUser ? t('settings.modal.btn_save', 'Save Changes') : t('settings.modal.btn_create', 'Create User')}
                            </Button>
                        </div>
                    </Form>
                </div>
            </Modal>
        </div>
    );
};

export default SettingPage;