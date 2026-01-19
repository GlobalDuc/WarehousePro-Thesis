import React, { useEffect, useState } from 'react';
import { Card, Row, Col, List, Avatar, notification, Table, Progress } from 'antd';
import { 
    ArrowUpOutlined, ArrowDownOutlined, ShoppingCartOutlined, 
    DollarOutlined, WarningOutlined, AppstoreOutlined, GoldOutlined 
} from '@ant-design/icons';
import { getDashboardSummary } from '../services/dashboardService';
import dayjs from 'dayjs';
import { HubConnectionBuilder } from '@microsoft/signalr';
import axiosClient from '../services/axiosClient';
import { APP_THEME } from '../config/themeConfig';

// 1. IMPORT HOOKS
import { useTranslation } from 'react-i18next';
import { useCurrency } from '../context/CurrencyContext'; 

// --- COMPONENT THẺ THỐNG KÊ (STAT CARD) ---
const StatCard = ({ title, value, icon, color, subTitle }) => {
    const colorMap = {
        blue: { bg: 'bg-blue-50 dark:bg-blue-900/20', text: 'text-blue-600 dark:text-blue-400' },
        green: { bg: 'bg-green-50 dark:bg-green-900/20', text: 'text-green-600 dark:text-green-400' },
        purple: { bg: 'bg-purple-50 dark:bg-purple-900/20', text: 'text-purple-600 dark:text-purple-400' },
        red: { bg: 'bg-red-50 dark:bg-red-900/20', text: 'text-red-600 dark:text-red-400' },
    };

    const selectedColor = colorMap[color] || colorMap.blue;

    return (
        <Card 
            variant="borderless" 
            className="shadow-sm h-full hover:shadow-md transition-all dark:bg-[#1f1f1f] dark:border-gray-800"
            bodyStyle={{ padding: '20px' }}
        >
            <div className="flex justify-between items-center mb-3">
                <span className="text-gray-500 dark:text-gray-400 font-medium text-[13px] uppercase tracking-wide">
                    {title}
                </span>
                <div className={`p-2 rounded-lg ${selectedColor.bg} ${selectedColor.text}`}>
                   {icon}
                </div>
            </div>
            <div className="text-2xl font-bold text-gray-800 dark:text-white mb-1 truncate" title={value}>
                {value}
            </div>
            {subTitle && <div className="text-xs text-gray-400 dark:text-gray-500">{subTitle}</div>}
        </Card>
    );
};

const DashboardPage = () => {
    // 2. SỬ DỤNG HOOKS
    const { t } = useTranslation();
    const { formatCurrency } = useCurrency();

    const [stats, setStats] = useState({
        totalProducts: 0,
        totalInventoryValue: 0,
        lowStockProducts: 0,
        revenueThisMonth: 0,
        growthRate: 0,
        recentActivities: [],
        topStockProducts: [] 
    });

    const loadData = () => {
        getDashboardSummary().then(setStats).catch(console.error);
    };

    // --- SIGNALR REALTIME ---
    useEffect(() => {
        loadData();
        
        const baseUrl = axiosClient.defaults.baseURL.replace('/api', ''); 
        
        const connection = new HubConnectionBuilder()
            .withUrl(`${baseUrl}/hubs/inventory`)
            .withAutomaticReconnect()
            .build();

        connection.start().catch(err => console.error("Lỗi SignalR:", err));
        
        connection.on("ReceiveUpdate", (msg) => {
            notification.info({ 
                message: t('common.notification'),
                description: msg, 
                placement: 'bottomRight',
                className: 'dark:bg-[#1f1f1f] dark:text-white dark:border-gray-700'
            });
            loadData();
        });
        
        return () => connection.stop();
    }, [t]);

    // --- CẤU HÌNH CỘT TABLE ---
    const stockColumns = [
        { 
            title: t('col.code'), 
            dataIndex: 'name', 
            render: t => <b className="dark:text-gray-200">{t}</b> 
        },
        { 
            title: t('dashboard.table.value'), 
            dataIndex: 'value', 
            align: 'right',
            // Dùng formatCurrency từ Context
            render: v => <span className="text-blue-600 dark:text-blue-400 font-bold">{formatCurrency(v)}</span> 
        },
        {
            title: t('dashboard.table.ratio'), 
            dataIndex: 'value', 
            align: 'center',
            width: 150,
            render: (v) => {
                const percent = stats.totalInventoryValue > 0 ? (v / stats.totalInventoryValue) * 100 : 0;
                return (
                    <Progress 
                        percent={parseFloat(percent.toFixed(1))} 
                        size="small" 
                        status="active" 
                        strokeColor={APP_THEME.colors.primary} 
                        trailColor="rgba(0,0,0,0.06)" 
                    />
                );
            }
        }
    ];

    return (
        <div className="p-6 bg-[#f0f2f5] dark:bg-[#141414] min-h-screen font-['Inter'] transition-colors duration-300">
            
            {/* Tiêu đề trang */}
            <h2 className="text-2xl font-bold mb-6 text-gray-800 dark:text-white">
                {t('dashboard.title')} 
            </h2>

            {/* --- HÀNG 1: KPIs --- */}
            <Row gutter={[16, 16]} className="mb-6">
                <Col xs={24} sm={12} lg={6}>
                    <StatCard 
                        title={t('dashboard.stat.inventory_value')} 
                        value={formatCurrency(stats.totalInventoryValue)} 
                        icon={<DollarOutlined className="text-xl"/>}
                        color="blue"
                        subTitle={t('dashboard.stat.inventory_desc')}
                    />
                </Col>
                <Col xs={24} sm={12} lg={6}>
                    <StatCard 
                        title={t('dashboard.stat.revenue')} 
                        value={formatCurrency(stats.revenueThisMonth)} 
                        icon={<ShoppingCartOutlined className="text-xl"/>}
                        color="green"
                        subTitle={
                            <span className={stats.growthRate >= 0 ? "text-green-500" : "text-red-500"}>
                                {stats.growthRate >= 0 ? <ArrowUpOutlined/> : <ArrowDownOutlined/>} {Math.abs(stats.growthRate)}% {t('dashboard.stat.vs_last_month')}
                            </span>
                        }
                    />
                </Col>
                <Col xs={24} sm={12} lg={6}>
                    <StatCard 
                        title={t('dashboard.stat.products')} 
                        value={stats.totalProducts} 
                        icon={<AppstoreOutlined className="text-xl"/>}
                        color="purple"
                        subTitle={t('dashboard.stat.products_desc')}
                    />
                </Col>
                <Col xs={24} sm={12} lg={6}>
                     <StatCard 
                        title={t('dashboard.stat.low_stock')} 
                        value={stats.lowStockProducts} 
                        icon={<WarningOutlined className="text-xl"/>}
                        color="red"
                        subTitle={t('dashboard.stat.low_stock_desc')}
                    />
                </Col>
            </Row>

            {/* --- HÀNG 2: TOP TỒN KHO & HOẠT ĐỘNG GẦN ĐÂY --- */}
            <Row gutter={[16, 16]}>
                
                {/* 🟢 TOP TỒN KHO */}
                <Col xs={24} lg={14}>
                    <Card 
                        title={<span className="dark:text-white flex items-center gap-2"><GoldOutlined /> {t('dashboard.top_products_title')}</span>} 
                        variant="borderless" 
                        className="shadow-sm h-full dark:bg-[#1f1f1f] dark:border-gray-800"
                        headStyle={{ borderBottom: '1px solid #303030' }}
                    >
                        <Table 
                            dataSource={stats.topStockProducts} 
                            columns={stockColumns} 
                            pagination={false} 
                            rowKey="name"
                            size="small"
                            rowClassName="dark:hover:bg-[#2a2a2a]"
                        />
                    </Card>
                </Col>

                {/* 🟢 GIAO DỊCH MỚI NHẤT */}
                <Col xs={24} lg={10}>
                    <Card 
                        title={<span className="dark:text-white">{t('dashboard.recent_activities.title')}</span>} 
                        variant="borderless" 
                        className="shadow-sm h-full dark:bg-[#1f1f1f] dark:border-gray-800"
                        headStyle={{ borderBottom: '1px solid #303030' }}
                    >
                        <List
                            itemLayout="horizontal"
                            dataSource={stats.recentActivities}
                            renderItem={(item) => (
                                <List.Item className="dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-[#2a2a2a] transition-colors px-2 rounded cursor-default">
                                    <List.Item.Meta
                                        avatar={
                                            <Avatar 
                                                style={{ 
                                                    backgroundColor: item.type === 'IMPORT' 
                                                        ? 'rgba(82, 196, 26, 0.2)' 
                                                        : 'rgba(245, 34, 45, 0.2)', 
                                                    color: item.type === 'IMPORT' ? '#52c41a' : '#f5222d' 
                                                }} 
                                                icon={item.type === 'IMPORT' ? <ArrowDownOutlined /> : <ArrowUpOutlined />} 
                                            />
                                        }
                                        title={
                                            <div className="flex justify-between items-center">
                                                <span className="font-bold text-sm dark:text-gray-200">
                                                    {item.type === 'IMPORT' ? t('common.import') : t('common.export')} #{item.id.toString().substring(0,5).toUpperCase()}
                                                </span>
                                                <span className="font-bold text-blue-600 dark:text-blue-400">
                                                    {formatCurrency(item.totalAmount)}
                                                </span>
                                            </div>
                                        }
                                        description={
                                            <div className="flex justify-between text-xs text-gray-400 dark:text-gray-500 mt-1">
                                                <span className="truncate max-w-[150px]" title={item.note}>
                                                    {item.note || t('common.no_note')}
                                                </span>
                                                <span>{dayjs(item.date).format(APP_THEME.format.dateTime)}</span>
                                            </div>
                                        }
                                    />
                                </List.Item>
                            )}
                        />
                    </Card>
                </Col>
            </Row>
        </div>
    );
};

export default DashboardPage;