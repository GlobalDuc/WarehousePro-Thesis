import { Modal, Form, Radio, DatePicker, theme } from 'antd';
import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next'; 

const { RangePicker } = DatePicker;

const ExportModal = ({ open, onClose, onExport, selectedCount }) => {
  const { t } = useTranslation(); // 👈 Init Hook
  const [form] = Form.useForm();
  const [exportScope, setExportScope] = useState('ALL');
  
  // Lấy màu từ theme (Sáng/Tối)
  const { token } = theme.useToken(); 

  useEffect(() => {
    if (open) {
      setTimeout(() => {
        form.resetFields();
        setExportScope('ALL');
      }, 0);
    }
  }, [open, form]);

  const handleOk = () => {
    form.validateFields().then((values) => {
      const filterData = {
        format: values.format,
        fromDate: values.dateRange ? values.dateRange[0].toISOString() : null,
        toDate: values.dateRange ? values.dateRange[1].toISOString() : null,
        transactionIds: exportScope === 'SELECTED' ? null : null // Logic ID xử lý ở Parent
      };
      
      onExport(filterData);
      onClose();
    });
  };

  return (
    <Modal
      title={t('transaction.modal.export_title')} // "Tùy Chọn Xuất Dữ Liệu"
      open={open}
      onCancel={onClose}
      onOk={handleOk}
      okText={t('transaction.btn.download')} // "Tải Xuống"
      cancelText={t('btn.cancel')} // "Hủy"
      destroyOnHidden={true}
    >
      <Form
        form={form}
        layout="vertical"
        initialValues={{ format: 'EXCEL' }}
        preserve={false}
      >
        {/* 1. Phạm vi dữ liệu */}
        <Form.Item label={t('transaction.export.scope')}>
          <Radio.Group value={exportScope} onChange={(e) => setExportScope(e.target.value)}>
            <Radio value="ALL">{t('transaction.export.all')}</Radio>
            <Radio value="SELECTED" disabled={selectedCount === 0}>
              {/* Dùng interpolation để chèn số lượng */}
              {t('transaction.export.selected', { count: selectedCount })}
            </Radio>
          </Radio.Group>
        </Form.Item>

        {/* 2. Chọn ngày */}
        {exportScope === 'ALL' && (
          <Form.Item label={t('transaction.export.date_range')} name="dateRange">
            <RangePicker style={{ width: '100%' }} />
          </Form.Item>
        )}

        {/* 3. Định dạng xuất */}
        <Form.Item
          label={t('transaction.export.format')}
          name="format"
          rules={[{ required: true }]}
        >
          <Radio.Group buttonStyle="solid">
            <Radio.Button value="EXCEL">📊 {t('transaction.export.type_excel')}</Radio.Button>
            <Radio.Button value="ZIP">🗂️ {t('transaction.export.type_zip')}</Radio.Button>
          </Radio.Group>
        </Form.Item>

        {/* Chú thích màu text động theo theme */}
        <div style={{ 
            fontSize: 12, 
            color: token.colorTextDescription, // Màu tự động đổi theo Dark/Light
            marginTop: -10, 
            marginBottom: 20 
        }}>
            <div>{t('transaction.export.hint_excel')}</div>
            <div>{t('transaction.export.hint_zip')}</div>
        </div>

      </Form>
    </Modal>
  );
};

export default ExportModal;