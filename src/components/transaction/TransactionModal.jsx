/* eslint-disable react-hooks/exhaustive-deps */
import { useState, useEffect } from 'react';
import { Modal, Form, Select, InputNumber, Button, Table, Radio, Input, message, Row, Col, Divider, Typography, Tag, theme, Switch, Card, Checkbox } from 'antd';
import { DeleteOutlined, PlusOutlined, ScanOutlined, FileImageOutlined, BulbOutlined, DropboxOutlined, BellOutlined, TeamOutlined, MailOutlined } from '@ant-design/icons';
import { getProducts, getProductBySku } from '../../services/productService';
import { getPartners } from '../../services/partnerService';
import { getWarehouses, checkStockLocation } from '../../services/warehouseService';
import axiosClient from '../../services/axiosClient';
import BarcodeScanner from './BarcodeScanner';
import InvoiceScanner from './InvoiceScanner';
import { useTranslation } from 'react-i18next';

const { Option } = Select;
const { TextArea } = Input;
const { Text } = Typography;

const TransactionModal = ({ open, onClose, onSubmit }) => {
  const { t } = useTranslation();
  const [form] = Form.useForm();
  const { token } = theme.useToken();

  // Data Sources
  const [products, setProducts] = useState([]);
  const [partners, setPartners] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [chatGroups, setChatGroups] = useState([]);
  const [templates, setTemplates] = useState([]); // 👈 State for email templates

  // Form State
  const [cartItems, setCartItems] = useState([]);
  const [transactionType, setTransactionType] = useState('IMPORT');

  // WMS State
  const [selectedWarehouseId, setSelectedWarehouseId] = useState(null);
  const [availableLocations, setAvailableLocations] = useState([]);
  const [filteredLocations, setFilteredLocations] = useState([]);
  const [stockSuggestion, setStockSuggestion] = useState([]);

  // Scanner & Notify & Email State
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isInvoiceScannerOpen, setIsInvoiceScannerOpen] = useState(false);
  const [isNotifyEnabled, setIsNotifyEnabled] = useState(false);
  const [sendEmail, setSendEmail] = useState(false); // 👈 State for email checkbox

  const totalAmount = cartItems.reduce((sum, item) => sum + item.total, 0);

  useEffect(() => {
    if (open) {
      const fetchData = async () => {
        try {
          const [prodRes, partnerData, wareData, chatRes, templateRes] = await Promise.all([
            getProducts({ page: 1, size: 1000 }),
            getPartners(),
            getWarehouses(),
            axiosClient.get('/Chat/my-groups'),
            axiosClient.get('/EmailTemplate') // 👈 Call API for email templates
          ]);

          if (prodRes.items) setProducts(prodRes.items);
          else if (Array.isArray(prodRes)) setProducts(prodRes);
          else setProducts([]);

          setPartners(partnerData);
          setWarehouses(wareData);
          setChatGroups(chatRes.data || []);
          setTemplates(templateRes.data || []); // Save templates
        } catch (error) {
          console.error(error);
          message.error(t('common.error'));
        }
      };
      fetchData();

      // Reset form state
      setTimeout(() => {
        setCartItems([]);
        setSelectedWarehouseId(null);
        setAvailableLocations([]);
        setFilteredLocations([]);
        setStockSuggestion([]);
        setIsNotifyEnabled(false);
        setSendEmail(false); // Reset email checkbox
        form.resetFields();
      }, 0);
    }
  }, [open, form, t]);

  const handleWarehouseChange = (whId) => {
    setSelectedWarehouseId(whId);
    const wh = warehouses.find(w => w.id === whId);
    const locs = wh ? wh.locations : [];
    setAvailableLocations(locs);
    setFilteredLocations(transactionType === 'IMPORT' ? locs : []);
    if (cartItems.length > 0) {
      message.warning(t('transaction_modal.msg.wh_changed'));
      setCartItems([]);
    }
    setStockSuggestion([]);
    form.setFieldsValue({ locationId: null, productId: null });
  };

  const handleTypeChange = (e) => {
    const newType = e.target.value;
    setTransactionType(newType);
    form.setFieldValue('partnerId', null);
    if (newType === 'IMPORT') setFilteredLocations(availableLocations);
    else { setFilteredLocations([]); form.setFieldValue('locationId', null); }
    setStockSuggestion([]);
  };

  const handleProductSelect = async (productId) => {
    if (!productId) return;
    if (transactionType === 'IMPORT') { setFilteredLocations(availableLocations); return; }
    try {
      form.setFieldValue('locationId', null); setFilteredLocations([]);
      const stocks = await checkStockLocation(productId);
      const stocksInCurrentWarehouse = stocks.filter(s => {
        const apiWhId = s.warehouseId || s.WarehouseId;
        return apiWhId && String(apiWhId).toLowerCase() === String(selectedWarehouseId).toLowerCase();
      });
      setStockSuggestion(stocksInCurrentWarehouse);
      const validLocationIds = stocksInCurrentWarehouse.map(s => s.locationId || s.LocationId);
      const validLocations = availableLocations.filter(loc => validLocationIds.includes(loc.id));
      setFilteredLocations(validLocations);
      if (validLocations.length === 0) message.warning(t('transaction_modal.msg.no_stock'));
    } catch (error) { console.error(error); }
  };

  const handleScan = async (code) => {
    try {
      let skuToSearch = code;
      if (code && code.includes('/scan/product/')) {
        const parts = code.split('/scan/product/');
        if (parts.length > 1) {
          skuToSearch = parts[1].split('?')[0].trim();
        }
      }
      if (!skuToSearch) throw new Error("Empty QR Code");
      
      message.loading({ content: 'Searching for product...', key: 'scan_msg' });
      
      const foundProduct = await getProductBySku(skuToSearch);
      
      if (!foundProduct) throw new Error("Product not found in system");
      
      message.success({ content: `Found: ${foundProduct.name}`, key: 'scan_msg' });
      
      form.setFieldsValue({ productId: foundProduct.id });
      handleProductSelect(foundProduct.id);
    } catch (error) {
      console.error(error);
      message.error({ content: `Error: ${error.message || 'Invalid code'}`, key: 'scan_msg' });
    }
  };

  const handleAddItem = (values) => {
    if (!selectedWarehouseId) { message.error(t('transaction_modal.msg.select_wh_first')); return; }
    const selectedProduct = products.find(p => p.id === values.productId);
    const selectedLocation = availableLocations.find(l => l.id === values.locationId);
    if (!selectedProduct) { message.error(t('transaction_modal.msg.invalid_product')); return; }
    if (transactionType === 'EXPORT' && stockSuggestion.length > 0) {
      const stockAtLocation = stockSuggestion.find(s => s.locationId === values.locationId);
      if (stockAtLocation && values.quantity > stockAtLocation.quantity) {
        message.error(t('transaction_modal.msg.stock_limit', { qty: stockAtLocation.quantity })); return;
      }
    }
    const newItem = {
      key: Date.now(), productId: values.productId, productName: selectedProduct.name,
      quantity: values.quantity, unitPrice: values.unitPrice, total: values.quantity * values.unitPrice,
      locationId: values.locationId, locationCode: selectedLocation ? selectedLocation.code : 'N/A',
      locationZone: selectedLocation ? selectedLocation.zone : ''
    };
    setCartItems([...cartItems, newItem]);
    form.setFieldsValue({ productId: null, quantity: 1, unitPrice: 0, locationId: null });
    setStockSuggestion([]);
    if (transactionType === 'EXPORT') setFilteredLocations([]);
  };

  const handleRemoveItem = (key) => setCartItems(cartItems.filter(item => item.key !== key));
  const handleInvoiceScan = (items) => {
    setCartItems(prev => [...prev, ...items.map(i => ({ ...i, key: Date.now() + Math.random(), locationId: null, locationCode: 'Unselected' }))]);
    message.info(t('transaction_modal.msg.ocr_done'));
  };

  // --- SUBMIT FUNCTION (UPDATED EMAIL LOGIC) ---
  const handleSubmit = () => {
    if (cartItems.length === 0) { message.error(t('transaction_modal.msg.empty_cart')); return; }
    if (!selectedWarehouseId) { message.error(t('transaction_modal.msg.select_wh_first')); return; }

    form.validateFields(['partnerId', 'amountPaid', 'note', 'notifyGroupId', 'emailTemplateId']).then(values => {
      
      const notifyGroupId = isNotifyEnabled ? values.notifyGroupId : null;
      if (isNotifyEnabled && !notifyGroupId) {
        message.error(t('transaction_modal.msg.select_group_required'));
        return;
      }

      // Validate email template
      if (sendEmail && !values.emailTemplateId) {
        message.error("Please select an email template to send");
        return;
      }

      const finalData = {
        type: transactionType,
        partnerId: values.partnerId,
        warehouseId: selectedWarehouseId,
        note: values.note,
        items: cartItems.map(item => ({
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          locationId: item.locationId
        })),
        amountPaid: values.amountPaid || 0,
        notifyGroupId: notifyGroupId,
        
        // 👇 Send Email info to Backend
        sendEmail: sendEmail,
        emailTemplateId: sendEmail ? values.emailTemplateId : null
      };
      
      onSubmit(finalData);
    }).catch(info => {
      console.log('Validate Failed:', info);
      message.error(t('transaction_modal.msg.check_info'));
    });
  };

  const columns = [
    { title: t('transaction_modal.col.product'), dataIndex: 'productName', width: 200, render: (text) => <span style={{ color: token.colorText }}>{text}</span> },
    { title: t('transaction_modal.col.location'), dataIndex: 'locationCode', width: 150, render: (code, record) => <Tag color={code === 'Unselected' || code === 'Chưa chọn' ? 'red' : 'geekblue'}>{code} {record.locationZone ? `(${record.locationZone})` : ''}</Tag> },
    { title: t('transaction_modal.col.qty'), dataIndex: 'quantity', width: 80, align: 'center' },
    { title: t('transaction_modal.col.price'), dataIndex: 'unitPrice', width: 120, align: 'right', render: (val) => new Intl.NumberFormat('en-US').format(val) },
    { title: t('transaction_modal.col.total'), dataIndex: 'total', width: 120, align: 'right', render: (val) => <b style={{ color: token.colorTextHeading }}>{new Intl.NumberFormat('en-US').format(val)}</b> },
    { width: 60, align: 'center', render: (_, record) => <Button danger type="text" size="small" icon={<DeleteOutlined />} onClick={() => handleRemoveItem(record.key)} /> }
  ];

  return (
    <Modal
      title={
        <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 18 }}>
          {transactionType === 'IMPORT' ? <PlusOutlined style={{ color: token.colorSuccess }} /> : <DropboxOutlined style={{ color: token.colorError }} />}
          <span style={{ color: token.colorTextHeading }}>{transactionType === 'IMPORT' ? t('transaction_modal.title_import') : t('transaction_modal.title_export')}</span>
        </span>
      }
      open={open}
      onCancel={onClose}
      width="100%"
      style={{ maxWidth: 1000, top: 20, padding: 0 }}
      bodyStyle={{ padding: '16px' }}
      onOk={handleSubmit}
      okText={t('transaction_modal.btn.save')}
      cancelText={t('btn.cancel')}
      maskClosable={false}
    >
      <Form form={form} layout="vertical">
        {/* --- HEADER RESPONSIVE --- */}
        <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
          <Col xs={24} md={8}>
            <span style={{ fontWeight: 'bold', display: 'block', marginBottom: 4 }}>{t('transaction_modal.label.type')}:</span>
            <Radio.Group value={transactionType} onChange={handleTypeChange} buttonStyle="solid" style={{ width: '100%', display: 'flex' }}>
              <Radio.Button value="IMPORT" style={{ flex: 1, textAlign: 'center' }}>{t('transaction_modal.type.import')}</Radio.Button>
              <Radio.Button value="EXPORT" style={{ flex: 1, textAlign: 'center' }}>{t('transaction_modal.type.export')}</Radio.Button>
            </Radio.Group>
          </Col>
          <Col xs={24} md={8}>
            <span style={{ fontWeight: 'bold', display: 'block', marginBottom: 4 }}>{t('transaction_modal.label.warehouse')}:</span>
            <Select placeholder={t('transaction_modal.placeholder.select_wh')} onChange={handleWarehouseChange} value={selectedWarehouseId} style={{ width: '100%' }}>
              {warehouses.map(w => (<Option key={w.id} value={w.id}>{w.name}</Option>))}
            </Select>
          </Col>
          <Col xs={24} md={8}>
            <span style={{ fontWeight: 'bold', display: 'block', marginBottom: 4 }}>{t('app.group.partners')}:</span>
            <Form.Item name="partnerId" style={{ marginBottom: 0 }}>
              <Select placeholder={transactionType === 'IMPORT' ? t('transaction_modal.label.partner_import') : t('transaction_modal.label.partner_export')} allowClear showSearch optionFilterProp="children" style={{ width: '100%' }}>
                {partners.filter(p => (transactionType === 'IMPORT' ? p.type === 'SUPPLIER' : p.type === 'CUSTOMER')).map(p => (<Option key={p.id} value={p.id}>{p.name} - {p.phone}</Option>))}
              </Select>
            </Form.Item>
          </Col>
        </Row>

        {/* --- 🔥 EMAIL NOTIFICATION FEATURE --- */}
        <div style={{ background: '#f0f5ff', padding: '10px 16px', borderRadius: 8, marginBottom: 16, border: '1px dashed #adc6ff' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <Checkbox 
                    checked={sendEmail} 
                    onChange={(e) => setSendEmail(e.target.checked)}
                >
                    <span style={{ fontWeight: 600, color: '#1d39c4' }}>
                        <MailOutlined /> Send email notification to customer
                    </span>
                </Checkbox>
                {sendEmail && <Tag color="blue">Auto-attach Excel file</Tag>}
            </div>

            {sendEmail && (
                <div style={{ marginTop: 10 }}>
                    <Form.Item 
                        name="emailTemplateId" 
                        label="Select Email Template:" 
                        style={{ marginBottom: 0 }}
                        rules={[{ required: true, message: 'Please select an email template' }]}
                    >
                        <Select placeholder="Select template (e.g., Invoice, Export Slip...)">
                            {templates.map(t => (
                                <Select.Option key={t.id} value={t.id}>{t.name}</Select.Option>
                            ))}
                        </Select>
                    </Form.Item>
                </div>
            )}
        </div>

        {/* --- INPUT FRAME --- */}
        <div style={{ background: token.colorFillAlter, padding: 16, borderRadius: token.borderRadiusLG, marginBottom: 24, border: `1px dashed ${token.colorBorder}` }}>
          {!selectedWarehouseId && <div style={{ color: token.colorError, marginBottom: 8, fontSize: 12 }}>{t('transaction_modal.hint.select_wh_warn')}</div>}
          <Row gutter={[10, 10]} align="middle">
            <Col xs={12} sm={4} md={2}><Button icon={<ScanOutlined />} onClick={() => setIsScannerOpen(true)} block disabled={!selectedWarehouseId}>{t('transaction_modal.btn.scan_qr')}</Button></Col>
            <Col xs={12} sm={4} md={2}><Button icon={<FileImageOutlined />} onClick={() => setIsInvoiceScannerOpen(true)} block disabled={!selectedWarehouseId}>{t('transaction_modal.btn.scan_ocr')}</Button></Col>
            <Col xs={24} sm={16} md={10}>
              <Form.Item name="productId" rules={[{ required: true, message: '!' }]} style={{ marginBottom: 0 }}>
                <Select placeholder={t('transaction_modal.placeholder.select_product')} showSearch optionFilterProp="children" filterOption={(input, option) => (option?.label ?? '').toLowerCase().includes(input.toLowerCase())} onChange={handleProductSelect} style={{ width: '100%' }} dropdownMatchSelectWidth={false}>
                  {products.map(p => (<Option key={p.id} value={p.id} label={p.name}>{p.name} ({t('ai.stock')}: {p.stockQuantity})</Option>))}
                </Select>
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={5}>
              <Form.Item name="locationId" rules={[{ required: true, message: '!' }]} style={{ marginBottom: 0 }}>
                <Select placeholder={transactionType === 'EXPORT' ? (filteredLocations.length > 0 ? t('transaction_modal.placeholder.select_loc') : t('transaction_modal.placeholder.select_loc_warn')) : t('transaction_modal.placeholder.select_loc')} disabled={!selectedWarehouseId} showSearch optionFilterProp="children" style={{ width: '100%' }} dropdownMatchSelectWidth={false}>
                  {filteredLocations.map(l => {
                    const stockInfo = stockSuggestion.find(s => s.locationId === l.id);
                    return <Option key={l.id} value={l.id}>{l.code} {stockInfo ? `(${stockInfo.quantity})` : ''}</Option>
                  })}
                </Select>
              </Form.Item>
            </Col>
            <Col xs={12} sm={6} md={2}>
              <Form.Item name="quantity" initialValue={1} rules={[{ required: true }]} style={{ marginBottom: 0 }}>
                <InputNumber min={1} placeholder={t('transaction_modal.label.qty')} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={12} sm={6} md={3}>
              <Form.Item name="unitPrice" initialValue={0} rules={[{ required: true }]} style={{ marginBottom: 0 }}>
                <InputNumber min={0} placeholder={t('transaction_modal.label.price')} formatter={value => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={24} md={24} lg={24} style={{ textAlign: 'right' }}>
              <Button type="dashed" block icon={<PlusOutlined />} onClick={() => form.validateFields(['productId', 'quantity', 'unitPrice', 'locationId']).then(handleAddItem)}>
                {t('transaction_modal.btn.add_to_cart')}
              </Button>
            </Col>
          </Row>
          {transactionType === 'EXPORT' && stockSuggestion.length > 0 && (
            <div style={{ marginTop: 8, fontSize: 12, color: token.colorLink, display: 'flex', flexWrap: 'wrap', gap: 4 }}>
              <BulbOutlined /> {t('transaction_modal.hint.available_at')} {stockSuggestion.map(s => <Tag key={s.locationId} color="cyan">{s.locationCode} ({s.quantity})</Tag>)}
            </div>
          )}
        </div>

        <Table dataSource={cartItems} columns={columns} pagination={false} size="small" scroll={{ x: 700, y: 300 }} locale={{ emptyText: t('empty_data') }} bordered footer={() => (<div style={{ textAlign: 'right', fontWeight: 'bold', color: token.colorText }}>{t('transaction.detail_modal.total')}: <span style={{ color: token.colorError, fontSize: 18, marginLeft: 8 }}>{new Intl.NumberFormat('en-US').format(totalAmount)} ₫</span></div>)} />

        <Divider style={{ margin: '15px 0' }} />

        {/* --- 5. PAYMENT & NOTIFICATION --- */}
        <Row gutter={[16, 16]}>
          <Col xs={24} md={12}>
            {/* Note */}
            <Form.Item name="note" label={t('transaction_modal.label.note')}>
              <TextArea rows={3} placeholder={t('transaction_modal.placeholder.note')} />
            </Form.Item>

            {/* CHAT NOTIFICATION CONFIG */}
            <Card
              size="small"
              title={<span style={{ fontSize: 14, fontWeight: 600 }}><BellOutlined /> {t('transaction_modal.notify.title', 'Notification')}</span>}
              style={{ marginTop: 16, background: token.colorBgContainer, borderRadius: 8, borderColor: isNotifyEnabled ? token.colorPrimary : token.colorBorder }}
              bodyStyle={{ padding: '12px' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: isNotifyEnabled ? 12 : 0 }}>
                <span style={{ color: token.colorTextSecondary }}>{t('transaction_modal.notify.send_msg', 'Send to the group chat')}</span>
                <Switch
                  checked={isNotifyEnabled}
                  onChange={setIsNotifyEnabled}
                  checkedChildren={t('common.yes')}
                  unCheckedChildren={t('common.no')}
                />
              </div>

              {isNotifyEnabled && (
                <Form.Item
                  name="notifyGroupId"
                  label={t('transaction_modal.notify.select_group', 'Choose Chat Group')}
                  style={{ marginBottom: 0 }}
                  rules={[{ required: true, message: t('transaction_modal.notify.required') }]}
                >
                  <Select
                    placeholder={t('chat.select_group')}
                    suffixIcon={<TeamOutlined />}
                    style={{ width: '100%' }}
                  >
                    {chatGroups.map(g => (
                      <Option key={g.id} value={g.id}>{g.name}</Option>
                    ))}
                  </Select>
                </Form.Item>
              )}
            </Card>
          </Col>

          <Col xs={24} md={12}>
            <div style={{ background: token.colorFillAlter, padding: 16, borderRadius: token.borderRadiusLG, border: `1px solid ${token.colorBorderSecondary}` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <Text strong>{t('transaction_modal.label.total')}:</Text>
                <Text strong style={{ fontSize: 18, color: token.colorTextHeading }}>{new Intl.NumberFormat('en-US').format(totalAmount)} ₫</Text>
              </div>
              <Form.Item name="amountPaid" label={t('transaction_modal.label.paid')} initialValue={0} rules={[{ validator: (_, value) => value > totalAmount ? Promise.reject(t('transaction_modal.msg.paid_error')) : Promise.resolve() }]}>
                <InputNumber style={{ width: '100%' }} formatter={value => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')} addonAfter="₫" min={0} />
              </Form.Item>
              <Form.Item shouldUpdate={(prev, curr) => prev.amountPaid !== curr.amountPaid || cartItems !== prev.cartItems}>
                {({ getFieldValue }) => {
                  const remain = totalAmount - (getFieldValue('amountPaid') || 0);
                  const isDebt = remain > 0;
                  return (
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, paddingTop: 8, borderTop: `1px dashed ${token.colorBorder}` }}>
                      <Text>{isDebt ? t('transaction_modal.label.debt') : t('transaction_modal.label.paid_full')}</Text>
                      <Text strong style={{ color: isDebt ? token.colorError : token.colorSuccess, fontSize: 16 }}>{new Intl.NumberFormat('en-US').format(remain > 0 ? remain : 0)} ₫</Text>
                    </div>
                  );
                }}
              </Form.Item>
            </div>
          </Col>
        </Row>
      </Form>

      <BarcodeScanner open={isScannerOpen} onClose={() => setIsScannerOpen(false)} onScanSuccess={handleScan} />
      <InvoiceScanner open={isInvoiceScannerOpen} onClose={() => setIsInvoiceScannerOpen(false)} onScanComplete={handleInvoiceScan} products={products} />
    </Modal>
  );
};

export default TransactionModal;