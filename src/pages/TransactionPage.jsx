/* eslint-disable no-unused-vars */
import { useEffect, useState } from 'react';
import { Card, Table, Tag, Button, Typography, message, notification, DatePicker, Row, Col, Grid, Space } from 'antd';
import {
  PlusOutlined, ReloadOutlined, FileExcelOutlined, EyeOutlined,
  SwapRightOutlined, ArrowDownOutlined, ArrowUpOutlined
} from '@ant-design/icons';
import { getTransactions, createTransaction, exportTransactions } from '../services/transactionService';
import TransactionModal from '../components/transaction/TransactionModal';
import TransactionDetailModal from '../components/transaction/TransactionDetailModal';
// Import Modal Chung
import GeneralExportModal from '../components/common/GeneralExportModal'; 
import dayjs from 'dayjs';
import { HubConnectionBuilder } from '@microsoft/signalr';
import axiosClient from '../services/axiosClient';
import { APP_THEME } from '../config/themeConfig';
import { useTranslation } from 'react-i18next';
import { useCurrency } from '../context/CurrencyContext';
import { useSearchParams } from 'react-router-dom';

const { Title, Text } = Typography;
const { RangePicker } = DatePicker;
const { useBreakpoint } = Grid;

const TransactionPage = () => {
  const { t } = useTranslation();
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(false);
  const screens = useBreakpoint();
  const { formatCurrency } = useCurrency();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [detailTransaction, setDetailTransaction] = useState(null);

  const [selectedRowKeys, setSelectedRowKeys] = useState([]);
  const [dateRange, setDateRange] = useState([null, null]);

  // State Pagination riêng để quản lý chính xác
  const [pagination, setPagination] = useState({
    current: 1, 
    pageSize: 10, 
    total: 0,
    showSizeChanger: true, 
    pageSizeOptions: ['10', '20', '50', '100']
  });

  const [searchParams, setSearchParams] = useSearchParams();
  const viewIdFromUrl = searchParams.get('viewId');
  const { format } = APP_THEME;

  // 2. Load dữ liệu
  const loadData = async () => {
    setLoading(true);
    try {
      const data = await getTransactions();
      // Sắp xếp giảm dần theo ngày
      const sortedData = data.sort((a, b) => new Date(b.transactionDate) - new Date(a.transactionDate));
      
      setTransactions(sortedData);
      
      // Cập nhật total, giữ nguyên current và pageSize đang chọn
      setPagination(prev => ({
        ...prev,
        total: sortedData.length
      }));
      
      return sortedData;
    } catch (error) {
      console.error(error);
      return [];
    } finally {
      setLoading(false);
    }
  };

  // Hàm xử lý khi thay đổi phân trang (Trang hoặc Số dòng/trang)
  const handleTableChange = (newPagination) => {
    setPagination(prev => ({
        ...prev,
        current: newPagination.current,
        pageSize: newPagination.pageSize
    }));
  };

  // 3. SignalR & Initial Load
  useEffect(() => {
    const initData = async () => { await loadData(); };
    initData();

    const baseUrl = axiosClient.defaults.baseURL.replace('/api', '');
    const connection = new HubConnectionBuilder()
      .withUrl(`${baseUrl}/hubs/inventory`)
      .withAutomaticReconnect()
      .build();

    connection.start().catch(err => console.error("SignalR Error:", err));

    connection.on("ReceiveUpdate", (msg) => {
      notification.info({
        message: t('transaction.msg.notification_title'),
        description: msg,
        placement: 'bottomRight',
        className: 'dark:bg-[#1f1f1f] dark:text-white dark:border-gray-700'
      });
      loadData();
    });

    return () => connection.stop();
  }, [t]);

  // 4. Deep Link
  useEffect(() => {
    if (viewIdFromUrl && transactions.length > 0) {
      const targetTransaction = transactions.find(t => String(t.id).toLowerCase() === String(viewIdFromUrl).toLowerCase());
      if (targetTransaction) setDetailTransaction(targetTransaction);
    }
  }, [viewIdFromUrl, transactions]);

  // 5. CRUD Logic
  const handleCreate = async (data) => {
    try {
      await createTransaction(data);
      message.success(t('transaction.msg.create_success'));
      setIsModalOpen(false);
      loadData();
    } catch (error) {
      message.error(error.response?.data?.message || t('transaction.msg.create_error'));
    }
  };

  // Export Logic (Đồng bộ)
  const handleExportProcess = async (type) => {
    try {
      const filterData = {};
      if (type === 'selected') {
        if (selectedRowKeys.length === 0) {
            message.warning(t('transaction.msg.no_selection', 'Vui lòng chọn giao dịch để xuất!'));
            return;
        }
        filterData.transactionIds = selectedRowKeys;
      } else {
        if (dateRange[0] && dateRange[1]) {
            filterData.fromDate = dateRange[0].toISOString();
            filterData.toDate = dateRange[1].toISOString();
        }
      }

      message.loading({ content: t('transaction.msg.export_loading'), key: 'export' });
      await exportTransactions(filterData);
      message.success({ content: t('transaction.msg.export_success'), key: 'export' });

      setIsExportModalOpen(false);
      if (type === 'selected') setSelectedRowKeys([]);
      
    } catch (error) {
      message.error({ content: t('transaction.msg.export_error') + (error.message || ""), key: 'export' });
    }
  };

  // 6. Columns
  const columns = [
    {
      title: t('transaction.col.code'),
      dataIndex: 'id',
      width: 100,
      render: id => <span className="font-mono text-gray-500 dark:text-gray-400">#{String(id).substring(0, 6).toUpperCase()}</span>
    },
    {
      title: t('transaction.col.type'),
      dataIndex: 'type',
      width: 100,
      align: 'center',
      render: (type) => (
        <Tag
          color={type === 'IMPORT' ? 'success' : 'error'}
          className="font-bold flex items-center justify-center gap-1 w-20 mx-auto"
        >
          {type === 'IMPORT' ? <ArrowDownOutlined /> : <ArrowUpOutlined />}
          {type === 'IMPORT' ? t('transaction.type.import') : t('transaction.type.export')}
        </Tag>
      )
    },
    {
      title: t('transaction.col.date'),
      dataIndex: 'transactionDate',
      width: 140,
      render: (date) => <span className="text-gray-600 dark:text-gray-300">{dayjs(date).format(format.dateTime)}</span>
    },
    {
      title: t('transaction.col.note'),
      dataIndex: 'note',
      ellipsis: true,
      responsive: ['md'],
      render: txt => <span className="text-gray-500 italic">{txt || t('common.no_note')}</span>
    },
    {
      title: t('transaction.col.total'),
      dataIndex: 'totalAmount',
      align: 'right',
      width: 140,
      render: (val, r) => (
        <b className={`text-lg ${r.type === 'IMPORT' ? 'text-red-500' : 'text-green-600 dark:text-green-400'}`}>
          {formatCurrency(val)}
        </b>
      )
    },
    ...(screens.md ? [{
      title: t('transaction.col.action'),
      align: 'center',
      width: 100,
      fixed: 'right',
      render: (_, record) => (
        <Button
          type="text"
          icon={<EyeOutlined />}
          className="text-blue-600 hover:text-blue-500 dark:text-blue-400"
          onClick={(e) => {
            e.stopPropagation();
            setDetailTransaction(record);
          }}
        >
          {t('transaction.btn.detail')}
        </Button>
      )
    }] : [])
  ];

  const rowSelection = {
    selectedRowKeys,
    onChange: (newSelectedRowKeys) => setSelectedRowKeys(newSelectedRowKeys),
  };

  return (
    <div className="p-4 md:p-6 bg-[#f0f2f5] dark:bg-[#141414] min-h-screen transition-colors duration-300">
      <Card className="shadow-sm dark:bg-[#1f1f1f] dark:border-gray-800">
        {/* Header */}
        <div className="p-5 border-b border-gray-100 dark:border-gray-800 flex flex-wrap justify-between items-center gap-4">
          <div>
            <Title level={4} className="!mb-0 !text-gray-800 dark:!text-white flex items-center gap-2">
              {t('transaction.title')}
            </Title>
            <Text className="text-gray-400 text-xs">{t('transaction.subtitle')}</Text>
          </div>

          <div className="flex flex-wrap gap-2 justify-end flex-1">
            <RangePicker
              onChange={(dates) => setDateRange(dates)}
              placeholder={t('transaction.placeholder.date_range', { returnObjects: true })}
              className="w-full md:w-auto flex-grow md:flex-grow-0"
              style={{ minWidth: '220px' }}
              format="DD/MM/YYYY"
            />

            <Button
              icon={<FileExcelOutlined />}
              onClick={() => setIsExportModalOpen(true)}
              className="bg-green-600 hover:!bg-green-500 text-white border-green-600 flex-grow md:flex-grow-0"
            >
              {t('transaction.btn.export_excel')}
            </Button>

            <Button icon={<ReloadOutlined />} onClick={loadData} className="flex-grow md:flex-grow-0">
              {t('btn.refresh')}
            </Button>

            <Button type="primary" icon={<PlusOutlined />} onClick={() => setIsModalOpen(true)} className="flex-grow md:flex-grow-0">
              {t('transaction.btn.create')}
            </Button>
          </div>
        </div>

        {/* Thanh hiển thị số lượng chọn */}
        {selectedRowKeys.length > 0 && (
            <div className="px-5 py-2 bg-blue-50 text-blue-600 border-b border-blue-100 flex justify-between items-center animate-fade-in">
                <span className="font-medium">Selected <b>{selectedRowKeys.length}</b> items</span>
                <Button size="small" type="link" onClick={() => setSelectedRowKeys([])}>{t('btn.clear_selection', 'Clear')}</Button>
            </div>
        )}

        {/* Table */}
        <Table
          rowSelection={rowSelection}
          dataSource={transactions}
          columns={columns}
          loading={loading}
          rowKey="id"
          
          // --- SỬA LỖI PHÂN TRANG TẠI ĐÂY ---
          pagination={pagination} // Truyền object state pagination
          onChange={handleTableChange} // Bắt sự kiện thay đổi
          
          scroll={{ x: 800 }}
          size="middle"
          rowClassName="dark:hover:bg-[#2a2a2a]"
          onRow={(record) => ({
            onClick: () => {
              if (!screens.md) setDetailTransaction(record);
            },
            style: !screens.md ? { cursor: 'pointer' } : {}
          })}
        />
      </Card>

      <TransactionModal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleCreate}
      />

      <TransactionDetailModal
        open={!!detailTransaction}
        onClose={() => {
          setDetailTransaction(null);
          setSearchParams({});
        }}
        transaction={detailTransaction}
        zIndex={10005}
      />

      <GeneralExportModal
        open={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        onExport={handleExportProcess}
        selectedCount={selectedRowKeys.length}
        type="transaction"
      />
    </div>
  );
};

export default TransactionPage;