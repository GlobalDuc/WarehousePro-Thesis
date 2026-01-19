/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable no-unused-vars */
import { useEffect, useState } from 'react';
import axios from 'axios';
import { Card, Row, Col, Typography, Table, Tag, Button, message, Radio, DatePicker } from 'antd';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';
import { RocketOutlined, ReloadOutlined, BulbFilled, CalendarOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';

// Import service & config
import { getTopSelling } from '../services/dashboardService';
import { APP_THEME } from '../config/themeConfig';
import { useTheme } from '../context/ThemeContext';
import axiosClient from '../services/axiosClient';

const { Title, Text } = Typography;
const { RangePicker } = DatePicker;

const ReportPage = () => {
  // 1. KHỞI TẠO HOOK DỊCH
  const { t, i18n } = useTranslation();
  const { isDarkMode } = useTheme();
  const { format } = APP_THEME;

  // --- STATE BÁO CÁO TÀI CHÍNH ---
  const [topProducts, setTopProducts] = useState([]);
  const [financeData, setFinanceData] = useState([]);
  const [timeRange, setTimeRange] = useState('7days');
  const [customDates, setCustomDates] = useState([]);

  // --- STATE DỰ BÁO AI ---
  const [forecastData, setForecastData] = useState([]);
  const [loadingForecast, setLoadingForecast] = useState(false);
  const [training, setTraining] = useState(false);

  // 👇 2. HÀM FORMAT TIỀN TỆ ĐỘNG
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat(i18n.language === 'vi' ? 'vi-VN' : 'en-US', {
      style: 'currency',
      currency: i18n.language === 'vi' ? 'VND' : 'USD',
    }).format(amount);
  };

  // Màu biểu đồ Pie Chart
  const PIE_COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#AF19FF'];

  // API Config
  const API_URL = axiosClient.defaults.baseURL || '';

  // 1. Load dữ liệu ban đầu
  useEffect(() => {
    getTopSelling().then(setTopProducts).catch(console.error);
    loadForecast();
  }, []);

  // 2. Load biểu đồ khi đổi thời gian
  useEffect(() => {
    let url = `${API_URL}/Dashboard/chart-data`;

    if (timeRange === 'custom') {
      if (!customDates || customDates.length < 2) return;
      const fromStr = customDates[0].format('YYYY-MM-DD');
      const toStr = customDates[1].format('YYYY-MM-DD');
      url += `?from=${fromStr}&to=${toStr}`;
    } else {
      url += `?period=${timeRange}`;
    }

    axios.get(url)
      .then(res => {
        const mappedData = res.data.map(item => ({
          date: item.Date || item.date,
          Revenue: item.Export || item.export || 0,
          Cost: item.Import || item.import || 0
        }));
        setFinanceData(mappedData);
      })
      .catch(console.error);
  }, [timeRange, customDates]);

  const handleTimeRangeChange = (e) => {
    const val = e.target.value;
    setTimeRange(val);
    if (val !== 'custom') setCustomDates([]);
  };

  const handleDateChange = (dates) => {
    setCustomDates(dates);
    if (dates) setTimeRange('custom');
  };

  // --- CÁC HÀM AI ---
  const loadForecast = async () => {
    setLoadingForecast(true);
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`${API_URL}/Predict/forecast`, { headers: { Authorization: `Bearer ${token}` } });
      setForecastData(res.data);
    } catch {
      console.warn("Chưa có mô hình AI.");
    } finally {
      setLoadingForecast(false);
    }
  };

  const handleTrain = async () => {
    setTraining(true);
    try {
      const token = localStorage.getItem('token');
      const res = await axios.post(`${API_URL}/Predict/train`, {}, { headers: { Authorization: `Bearer ${token}` } });
      message.success(t('ai.train_success'));
      loadForecast();
    } catch (error) {
      message.error(t('ai.train_error') + (error.response?.data || error.message));
    } finally {
      setTraining(false);
    }
  };

  // --- CONFIG COLUMN TABLE ---
  const topProductColumns = [
    {
      title: 'Top',
      render: (_, __, i) => <Tag color="gold" className="font-bold">#{i + 1}</Tag>,
      width: 80,
      align: 'center'
    },
    {
      title: t('reports.table.product'), // "Tên sản phẩm"
      dataIndex: 'name',
      render: t => <b className="text-gray-800 dark:text-gray-200">{t}</b>
    },
    {
      title: t('reports.table.total_sold'), // "Số lượng bán"
      dataIndex: 'quantity',
      align: 'center',
      render: v => <b className="text-blue-600 dark:text-blue-400">{v}</b>
    },
    {
      title: t('reports.table.revenue'), // "Doanh thu"
      dataIndex: 'revenue',
      align: 'right',
      render: v => <b className="text-green-600 dark:text-green-400">{formatCurrency(v)}</b>
    },
  ];

  const forecastColumns = [
    {
      title: t('reports.table.product'),
      dataIndex: 'productName',
      render: t => <b className="text-gray-800 dark:text-gray-200">{t}</b>
    },
    { title: t('ai.stock'), dataIndex: 'stock', align: 'center' }, // "Tồn kho"
    { title: t('ai.sold_month'), dataIndex: 'soldMonth', align: 'center' }, // "Đã bán tháng này"
    {
      title: t('ai.forecast_next'), // "AI Dự báo tháng sau"
      dataIndex: 'forecastNextMonth',
      align: 'center',
      render: v => (
        <Tag color="purple" style={{ fontSize: 14, padding: '4px 10px' }} className="rounded-full">
          <RocketOutlined /> {Math.ceil(v)}
        </Tag>
      )
    },
    {
      title: t('ai.suggestion'), // "Đề xuất từ AI"
      dataIndex: 'advice',
      render: (text, r) => {
        // Logic dịch lời khuyên (Giả sử Backend trả về chuỗi tiếng Việt cố định, ta map sang key)
        // Nếu Backend trả về code (RECOMMEND_IMPORT) thì tốt hơn. Ở đây ta check text tạm.
        let adviceText = text;
        if (text === 'Nên nhập hàng' || text === 'Restock Needed') adviceText = t('ai.advice_import');
        else adviceText = t('ai.advice_ok');

        return (
          <span style={{ color: r.color, fontWeight: 'bold' }}>
            {text === 'Nên nhập hàng' ? '⚡ ' : '✅ '} {adviceText}
          </span>
        );
      }
    }
  ];

  // Custom Tooltip cho Recharts (Đa ngôn ngữ)
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white dark:bg-[#1f1f1f] p-3 border border-gray-200 dark:border-gray-700 shadow-lg rounded">
          <p className="font-bold mb-2 dark:text-white">{label}</p>
          {payload.map((entry, index) => {
             // Dịch tên series biểu đồ
             const name = entry.name === 'Cost' ? t('reports.chart.cost') : t('reports.chart.revenue');
             return (
                <p key={index} style={{ color: entry.color }} className="text-sm mb-1">
                  {name}: <b>{format.compactNumber(entry.value)}</b>
                </p>
             );
          })}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="p-6 bg-[#f0f2f5] dark:bg-[#141414] min-h-screen font-['Inter'] transition-colors duration-300">
      <div className="flex justify-between items-center mb-6">
        <Title level={2} className="!mb-0 !text-gray-800 dark:!text-white">
          📊 {t('reports.title')}
        </Title>
      </div>

      <Row gutter={[16, 16]}>

        {/* 🟢 BIỂU ĐỒ TÀI CHÍNH */}
        <Col span={24} lg={14}>
          <Card
            title={<span className="dark:text-white">{t('reports.subtitle')}</span>}
            className="shadow-sm h-full dark:bg-[#1f1f1f] dark:border-gray-800"
            headStyle={{ borderBottom: '1px solid #303030' }}
            extra={
              <div className="flex flex-wrap justify-end gap-2">
                <RangePicker
                  value={customDates}
                  onChange={handleDateChange}
                  style={{ width: 220 }}
                  placeholder={[t('common.start_date'), t('common.end_date')]} // "Từ ngày" - "Đến ngày"
                  format="DD/MM/YYYY"
                  className="hidden md:flex"
                />

                <Radio.Group value={timeRange} onChange={handleTimeRangeChange} size="middle" buttonStyle="solid">
                  <Radio.Button value="7days">{t('common.7days')}</Radio.Button>
                  <Radio.Button value="month">{t('common.month')}</Radio.Button>
                  <Radio.Button value="year">{t('common.year')}</Radio.Button>
                  <Radio.Button value="custom" className="md:hidden"><CalendarOutlined /></Radio.Button>
                </Radio.Group>
              </div>
            }
          >
            <div style={{ width: '100%', height: 350 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={financeData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDarkMode ? '#333' : '#eee'} />
                  <XAxis dataKey="date" stroke={isDarkMode ? '#aaa' : '#666'} />
                  <YAxis width={60} tickFormatter={(val) => format.compactNumber(val)} stroke={isDarkMode ? '#aaa' : '#666'} />
                  <RechartsTooltip content={<CustomTooltip />} />
                  <Legend formatter={(val) => val === 'Cost' ? t('reports.chart.cost') : t('reports.chart.revenue')} />
                  <Bar dataKey="Cost" name="Cost" fill="#ef4444" radius={[4, 4, 0, 0]} barSize={30} />
                  <Bar dataKey="Revenue" name="Revenue" fill="#22c55e" radius={[4, 4, 0, 0]} barSize={30} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </Col>

        {/* 🟢 BIỂU ĐỒ TRÒN */}
        <Col span={24} lg={10}>
          <Card
            title={<span className="dark:text-white">{t('reports.charts.top_selling')}</span>}
            className="shadow-sm h-full dark:bg-[#1f1f1f] dark:border-gray-800"
            headStyle={{ borderBottom: '1px solid #303030' }}
          >
            <div style={{ width: '100%', height: 350, display: 'flex', justifyContent: 'center' }}>
              {topProducts.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={topProducts}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={5}
                      dataKey="quantity"
                      nameKey="name"
                    >
                      {topProducts.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <RechartsTooltip />
                    <Legend layout="horizontal" verticalAlign="bottom" align="center" wrapperStyle={{ color: isDarkMode ? '#fff' : '#000' }} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-full text-gray-400">{t('empty_data')}</div>
              )}
            </div>
          </Card>
        </Col>

        {/* 🟢 BẢNG CHI TIẾT TOP SẢN PHẨM */}
        <Col span={24}>
          <Card
            title={<span className="dark:text-white">{t('reports.detail_title')}</span>}
            className="shadow-sm dark:bg-[#1f1f1f] dark:border-gray-800"
            headStyle={{ borderBottom: '1px solid #303030' }}
          >
            <Table
              dataSource={topProducts}
              rowKey="name"
              pagination={false}
              columns={topProductColumns}
              rowClassName="dark:hover:bg-[#2a2a2a]"
            />
          </Card>
        </Col>
      </Row>

      {/* 🟢 PHẦN DỰ BÁO AI
      <div className="mt-8">
        <Card className="shadow-md border-t-4 border-t-yellow-400 dark:bg-[#1f1f1f] dark:border-gray-800">
          <div className="flex justify-between mb-6 items-center flex-wrap gap-4">
            <div>
              <Title level={3} className="!mb-0 flex items-center gap-2 !text-gray-800 dark:!text-white">
                <BulbFilled style={{ color: '#faad14' }} /> {t('ai.title')}
              </Title>
              <Text className="text-gray-500 dark:text-gray-400 mt-1 block">
                {t('ai.subtitle')}
              </Text>
            </div>
            <div className="flex gap-2">
              <Button type="primary" icon={<RocketOutlined />} loading={training} onClick={handleTrain} size="large" className="bg-purple-600 hover:bg-purple-500 border-purple-600">
                 {t('ai.btn_train')}
              </Button>
              <Button icon={<ReloadOutlined />} onClick={loadForecast}>{t('btn.refresh')}</Button>
            </div>
          </div>
          <Table
            dataSource={forecastData}
            columns={forecastColumns}
            loading={loadingForecast}
            rowKey="productName"
            pagination={{ pageSize: 5 }}
            bordered
            rowClassName="dark:hover:bg-[#2a2a2a]"
          />
        </Card>
      </div> */}
    </div>
  );
};

export default ReportPage;