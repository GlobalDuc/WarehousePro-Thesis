/* eslint-disable no-unused-vars */
/* eslint-disable react-hooks/exhaustive-deps */
import React, { useEffect, useState } from 'react';
import {
    Card, Table, Tag, Typography, message, Button, Tooltip, Grid,
    Avatar, Drawer, Form, Select, DatePicker, Input, Switch, Empty
} from 'antd';
import {
    HistoryOutlined, ReloadOutlined, FilterOutlined,
    UserOutlined, DeleteOutlined, EditOutlined,
    PlusCircleOutlined, SearchOutlined, WarningOutlined,
    ArrowRightOutlined,
    BarcodeOutlined, HomeOutlined, AppstoreOutlined
} from '@ant-design/icons';
import axiosClient from '../services/axiosClient';
import { useTranslation } from 'react-i18next';
import dayjs from 'dayjs';
// --- IMPORT THÊM CÁC PLUGIN XỬ LÝ MÚI GIỜ ---
import relativeTime from 'dayjs/plugin/relativeTime';
import utc from 'dayjs/plugin/utc';           // Plugin hỗ trợ giờ UTC
import timezone from 'dayjs/plugin/timezone'; // Plugin hỗ trợ chuyển đổi múi giờ
import 'dayjs/locale/vi';
import 'dayjs/locale/en';

// Kích hoạt các plugin
dayjs.extend(relativeTime);
dayjs.extend(utc);
dayjs.extend(timezone);

const { Title, Text } = Typography;
const { useBreakpoint } = Grid;
const { RangePicker } = DatePicker;
const { Option } = Select;

const AuditLogPage = () => {
    const { t, i18n } = useTranslation();

    // Set default locale to English (or based on i18n)
    useEffect(() => {
        dayjs.locale('en');
    }, [i18n.language]);

    // --- STATE ---
    const [data, setData] = useState([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(false);

    const [pagination, setPagination] = useState({ current: 1, pageSize: 10 });
    const [filters, setFilters] = useState({ search: '', action: null, dateRange: null, onlySuspicious: false });

    const [isFilterOpen, setIsFilterOpen] = useState(false);
    const [filterForm] = Form.useForm();

    // --- LOAD DATA ---
    const loadData = async (page = 1, pageSize = 10, currentFilters = filters) => {
        setLoading(true);
        try {
            const params = {
                page,
                pageSize,
                search: currentFilters.search,
                action: currentFilters.action,
                onlySuspicious: currentFilters.onlySuspicious
            };

            if (currentFilters.dateRange && currentFilters.dateRange.length === 2) {
                // Backend expects UTC usually, sending ISO is fine
                params.fromDate = currentFilters.dateRange[0].toISOString();
                params.toDate = currentFilters.dateRange[1].toISOString();
            }

            const res = await axiosClient.get('/Audit', { params });

            // Handle both camelCase and PascalCase response
            const responseData = res.data ? (res.data.data || res.data.Data || []) : [];
            const responseTotal = res.data ? (res.data.total || res.data.Total || 0) : 0;

            setData(responseData);
            setTotal(responseTotal);
            setPagination({ ...pagination, current: page, pageSize });

        } catch (error) {
            console.error("Audit Log Error:", error);
            message.error("Failed to load audit logs.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { loadData(1, pagination.pageSize); }, []);

    // --- HANDLERS ---
    const handleTableChange = (newPagination) => {
        loadData(newPagination.current, newPagination.pageSize);
    };

    const handleSearch = (value) => {
        const newFilters = { ...filters, search: value };
        setFilters(newFilters);
        loadData(1, pagination.pageSize, newFilters);
    };

    const handleApplyFilter = (values) => {
        const newFilters = { ...filters, ...values };
        setFilters(newFilters);
        loadData(1, pagination.pageSize, newFilters);
        setIsFilterOpen(false);
    };

    const handleResetFilter = () => {
        filterForm.resetFields();
        const defaultFilters = { search: '', action: null, dateRange: null, onlySuspicious: false };
        setFilters(defaultFilters);
        loadData(1, 10, defaultFilters);
        setIsFilterOpen(false);
    };

    // --- HELPERS ---
    const safeParse = (jsonString) => {
        try { return typeof jsonString === 'string' ? JSON.parse(jsonString) : jsonString; } catch { return {}; }
    };

    // Hàm format ngày giờ sang múi giờ Việt Nam
    const formatDateTime = (dateStr) => {
        if (!dateStr) return '';
        // .utc() để báo input là giờ UTC
        // .tz(...) để chuyển sang giờ VN
        return dayjs.utc(dateStr).tz('Asia/Ho_Chi_Minh');
    };

    const getActionConfig = (action) => {
        switch (action) {
            case 'CREATE': return { color: 'green', icon: <PlusCircleOutlined />, label: 'Create' };
            case 'UPDATE': return { color: 'blue', icon: <EditOutlined />, label: 'Update' };
            case 'DELETE': return { color: 'red', icon: <DeleteOutlined />, label: 'Delete' };
            default: return { color: 'default', icon: <HistoryOutlined />, label: action };
        }
    };

    // --- TABLE COLUMNS ---
    const columns = [
        {
            title: 'Risk',
            dataIndex: 'isSuspicious',
            width: 70,
            align: 'center',
            render: (isSuspicious) => isSuspicious ? <Tooltip title="Suspicious Activity Detected"><WarningOutlined style={{ color: 'red', fontSize: 18 }} className="animate-pulse" /></Tooltip> : null
        },
        {
            title: 'Time',
            dataIndex: 'createdDate',
            width: 170,
            render: (date) => {
                const vnTime = formatDateTime(date);
                return (
                    <div className="flex flex-col">
                        <span className="font-medium text-gray-700 dark:text-gray-300">
                            {vnTime.format('HH:mm:ss')}
                        </span>
                        <span className="text-xs text-gray-400">
                            {vnTime.format('DD/MM/YYYY')}
                        </span>
                    </div>
                );
            }
        },
        {
            title: 'User',
            dataIndex: 'userId',
            width: 180,
            render: (user) => (
                <div className="flex items-center gap-2">
                    <Avatar size="small" style={{ backgroundColor: '#1890ff' }} icon={<UserOutlined />} />
                    <span className="font-medium truncate" style={{ maxWidth: 140 }} title={user}>{user}</span>
                </div>
            )
        },
        {
            title: 'Action',
            dataIndex: 'action',
            width: 120,
            render: (action) => {
                const config = getActionConfig(action);
                return <Tag color={config.color} icon={config.icon}>{config.label}</Tag>;
            }
        },
        {
            title: 'Entity',
            dataIndex: 'tableName',
            render: (table, record) => (
                <div>
                    <Tag color="geekblue">{table}</Tag>
                    <div className="text-xs text-gray-400 mt-1 flex items-center gap-1">
                        <BarcodeOutlined />
                        <span title={record.recordId} className="truncate w-24 block">{record.recordId}</span>
                    </div>
                </div>
            )
        }
    ];

    // --- 🔥 EXPANDED ROW (VIEW ONLY) ---
    const expandedRowRender = (record) => {
        const oldVal = safeParse(record.oldValues) || {};
        const newVal = safeParse(record.newValues) || {};
        const mergedData = { ...oldVal, ...newVal };
        const contextKeys = ['ProductName', 'WarehouseName', 'Sku', 'Code', 'Unit', 'Name'];
        const hasContext = contextKeys.some(k => mergedData[k]);
        const allKeys = [...new Set([...Object.keys(oldVal), ...Object.keys(newVal)])];
        const ignoredKeys = [
            'LastModifiedDate', 'LastModifiedBy', 'Id', 'CreatedDate', 'CreatedBy', 'IsDeleted',
            'ProductId', 'WarehouseId', ...contextKeys
        ];
        const diffKeys = allKeys.filter(k => !ignoredKeys.includes(k));

        return (
            <div className="bg-slate-50 dark:bg-[#1a1a1a] p-5 rounded-lg border border-slate-200 dark:border-gray-700 shadow-inner">
                {record.isSuspicious && (
                    <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded flex gap-3">
                        <WarningOutlined className="text-red-600 text-xl mt-1" />
                        <div>
                            <div className="font-bold text-red-700">SUSPICIOUS ACTIVITY</div>
                            <div className="text-red-600 text-sm">{record.riskNote}</div>
                        </div>
                    </div>
                )}

                {hasContext && (
                    <div className="mb-5 bg-white dark:bg-[#222] p-4 rounded-md border border-gray-200 dark:border-gray-700 shadow-sm">
                        <div className="flex items-start gap-4">
                            <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-full text-blue-500 text-xl">
                                <AppstoreOutlined />
                            </div>
                            <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
                                {mergedData.ProductName && (
                                    <div>
                                        <div className="text-xs text-gray-400 uppercase font-bold">Product Name</div>
                                        <div className="text-base font-bold text-gray-800 dark:text-gray-100">
                                            {mergedData.ProductName}
                                        </div>
                                        {mergedData.Sku && <div className="text-xs text-gray-500 mt-1">SKU: {mergedData.Sku}</div>}
                                    </div>
                                )}
                                {mergedData.WarehouseName && (
                                    <div>
                                        <div className="text-xs text-gray-400 uppercase font-bold">Warehouse</div>
                                        <div className="text-base font-medium text-gray-800 dark:text-gray-100 flex items-center gap-2">
                                            <HomeOutlined />
                                            {mergedData.WarehouseName}
                                        </div>
                                    </div>
                                )}
                                {!mergedData.ProductName && !mergedData.WarehouseName && mergedData.Name && (
                                    <div>
                                        <div className="text-xs text-gray-400 uppercase font-bold">Entity Name</div>
                                        <div className="text-base font-bold">{mergedData.Name}</div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                <h4 className="text-sm font-bold text-gray-600 dark:text-gray-400 mb-2 flex items-center gap-2">
                    <HistoryOutlined /> Value Changes:
                </h4>

                {diffKeys.length === 0 ? (
                    <Empty description="No value changes recorded" image={Empty.PRESENTED_IMAGE_SIMPLE} className="my-4" />
                ) : (
                    <div className="border rounded-md bg-white dark:bg-black overflow-hidden shadow-sm">
                        <div className="grid grid-cols-12 bg-gray-100 dark:bg-gray-800 p-2 font-bold text-xs uppercase text-gray-500 border-b">
                            <div className="col-span-3 pl-2">Field</div>
                            <div className="col-span-4 text-red-600">Old Value</div>
                            <div className="col-span-1 text-center">→</div>
                            <div className="col-span-4 text-green-600">New Value</div>
                        </div>
                        {diffKeys.map((key, idx) => {
                            const valOld = oldVal[key];
                            const valNew = newVal[key];

                            const formatVal = (v) => {
                                if (v === null || v === undefined) return <Tag>null</Tag>;
                                if (typeof v === 'boolean') return v ? <Tag color="green">TRUE</Tag> : <Tag color="red">FALSE</Tag>;
                                if (['price', 'cost', 'amount', 'total'].some(s => key.toLowerCase().includes(s)))
                                    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(v);
                                if (key === 'Quantity') return <span className="font-mono font-bold text-lg">{v}</span>;
                                return String(v);
                            };

                            return (
                                <div key={key} className={`grid grid-cols-12 p-3 text-sm items-center border-b last:border-0 hover:bg-gray-50 transition-colors ${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                                    <div className="col-span-3 pl-2 font-medium text-gray-700">{key}</div>
                                    <div className="col-span-4 break-words text-red-600/80 bg-red-50 inline-block px-2 rounded w-fit">{formatVal(valOld)}</div>
                                    <div className="col-span-1 text-center text-gray-300"><ArrowRightOutlined /></div>
                                    <div className="col-span-4 break-words font-bold text-green-700 bg-green-50 inline-block px-2 rounded w-fit">{formatVal(valNew)}</div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        );
    };

    return (
        <div className="p-4 md:p-6 bg-[#f0f2f5] dark:bg-[#141414] min-h-screen">
            <Card className="shadow-sm mb-4" bodyStyle={{ padding: '16px 24px' }}>
                <div className="flex flex-wrap justify-between items-center gap-4">
                    <div>
                        <Title level={4} className="!mb-0 flex items-center gap-2">
                            <HistoryOutlined className="text-blue-600" />
                            <span>System Audit & Control Logs</span>
                        </Title>
                        <Text type="secondary">Track activities, detect risks, and monitor system changes.</Text>
                    </div>
                    <div className="flex gap-2 w-full md:w-auto">
                        <Input
                            prefix={<SearchOutlined />}
                            placeholder="Search user, ID, content..."
                            className="w-full md:w-64"
                            onPressEnter={(e) => handleSearch(e.target.value)}
                            allowClear
                        />
                        <Button icon={<FilterOutlined />} onClick={() => setIsFilterOpen(true)}>Filters</Button>
                        <Button icon={<ReloadOutlined />} onClick={() => loadData(1, pagination.pageSize)} loading={loading} />
                    </div>
                </div>
            </Card>

            <Card className="shadow-md border-t-4 border-t-blue-500" bodyStyle={{ padding: 0 }}>
                <Table
                    columns={columns}
                    dataSource={data}
                    rowKey="id"
                    loading={loading}
                    pagination={{
                        ...pagination,
                        total: total,
                        showSizeChanger: true,
                        showTotal: (total) => `Total ${total} items`
                    }}
                    onChange={handleTableChange}
                    expandable={{
                        expandedRowRender,
                        rowExpandable: () => true,
                        expandRowByClick: true
                    }}
                    scroll={{ x: 1000 }}
                />
            </Card>

            <Drawer title="Advanced Filters" placement="right" onClose={() => setIsFilterOpen(false)} open={isFilterOpen} width={340}>
                <Form form={filterForm} layout="vertical" onFinish={handleApplyFilter} initialValues={filters}>
                    <Form.Item name="action" label="Action Type">
                        <Select placeholder="Select action" allowClear>
                            <Option value="ALL">All Actions</Option>
                            <Option value="CREATE">Create</Option>
                            <Option value="UPDATE">Update</Option>
                            <Option value="DELETE">Delete</Option>
                        </Select>
                    </Form.Item>
                    <Form.Item name="dateRange" label="Date Range">
                        <RangePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
                    </Form.Item>
                    <Form.Item name="onlySuspicious" label="Status" valuePropName="checked" className="mb-0">
                        <div className="flex justify-between items-center border p-3 rounded hover:bg-gray-50">
                            <span>Only Suspicious / Risks</span>
                            <Switch
                                onChange={(checked) => {
                                    filterForm.setFieldsValue({ onlySuspicious: checked });
                                }}
                            />
                        </div>
                    </Form.Item>
                    <div className="flex gap-2 mt-8">
                        <Button onClick={handleResetFilter} block>Reset</Button>
                        <Button type="primary" htmlType="submit" block>Apply</Button>
                    </div>
                </Form>
            </Drawer>
        </div>
    );
};

export default AuditLogPage;