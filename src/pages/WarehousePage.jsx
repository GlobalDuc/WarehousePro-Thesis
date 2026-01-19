import { useEffect, useState } from 'react';
import {
    Card, Table, Button, Modal, Form, Input, message, Collapse, Select,
    Empty, Row, Col, Tabs, InputNumber, Tag, Alert, theme, QRCode, Tooltip
} from 'antd';
import {
    PlusOutlined, HomeOutlined, AppstoreAddOutlined, EnvironmentOutlined,
    ThunderboltOutlined, QrcodeOutlined, PrinterOutlined, DeleteOutlined
} from '@ant-design/icons';
import { getWarehouses, createWarehouse, addLocation, generateLocations } from '../services/warehouseService';
import { getProvinces, getDistricts, getWards } from '../services/addressService';
import LocationMap from '../components/warehouse/LocationMap';
import './WarehouseCSS/WarehousePage.scss'
import { useTranslation } from 'react-i18next';

const { Panel } = Collapse;
const { Option } = Select;

const WarehousePage = () => {
    const { token } = theme.useToken();
    const { t } = useTranslation();

    const [warehouses, setWarehouses] = useState([]);
    const [loading, setLoading] = useState(false);

    // --- STATE QUẢN LÝ MODAL ---
    const [isWarehouseModalOpen, setIsWarehouseModalOpen] = useState(false);
    const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);

    // State cho Modal QR Code
    const [isQrModalOpen, setIsQrModalOpen] = useState(false);
    const [selectedLocationCode, setSelectedLocationCode] = useState(null);

    const [selectedWarehouseId, setSelectedWarehouseId] = useState(null);

    // --- STATE ĐỊA CHỈ ---
    const [provinces, setProvinces] = useState([]);
    const [districts, setDistricts] = useState([]);
    const [wards, setWards] = useState([]);
    const [mapAddress, setMapAddress] = useState('');

    // --- FORMS ---
    const [formWarehouse] = Form.useForm();
    const [formLocation] = Form.useForm();
    const [formGenerate] = Form.useForm();

    // --- HÀM LOAD DỮ LIỆU ---
    const loadData = async () => {
        setLoading(true);
        try {
            const data = await getWarehouses();
            setWarehouses(data);
        } catch (error) { message.error(t('common.error') + ": " + error); }
        finally { setLoading(false); }
    };

    useEffect(() => { loadData(); }, []);

    // --- LOGIC ĐỊA CHỈ ---
    useEffect(() => {
        if (isWarehouseModalOpen) {
            getProvinces().then(setProvinces).catch(console.error);
            setMapAddress('');
        }
    }, [isWarehouseModalOpen]);

    const updateMap = () => {
        const values = formWarehouse.getFieldsValue();
        if (values.province && values.district) {
            const fullAddr = `${values.street || ''}, ${values.ward || ''}, ${values.district}, ${values.province}`;
            setMapAddress(fullAddr);
        }
    };

    const handleProvinceChange = async (value) => {
        formWarehouse.setFieldsValue({ district: null, ward: null });
        setDistricts([]); setWards([]);
        const selectedProvince = provinces.find(p => p.full_name === value);
        if (selectedProvince) {
            const list = await getDistricts(selectedProvince.id);
            setDistricts(list);
        }
        updateMap();
    };

    const handleDistrictChange = async (value) => {
        formWarehouse.setFieldsValue({ ward: null });
        setWards([]);
        const selectedDistrict = districts.find(d => d.full_name === value);
        if (selectedDistrict) {
            const list = await getWards(selectedDistrict.id);
            setWards(list);
        }
        updateMap();
    };

    // --- HANDLE SUBMIT ---
    const handleCreateWarehouse = async (values) => {
        try {
            const fullAddress = `${values.street}, ${values.ward}, ${values.district}, ${values.province}`;
            await createWarehouse({ ...values, address: fullAddress });
            message.success(t('warehouse.msg.create_success'));
            setIsWarehouseModalOpen(false);
            formWarehouse.resetFields();
            loadData();
        } catch { message.error(t('warehouse.msg.create_error')); }
    };

    const handleAddLocation = async (values) => {
        try {
            await addLocation(selectedWarehouseId, values);
            message.success(t('warehouse.msg.add_location_success'));
            setIsLocationModalOpen(false);
            formLocation.resetFields();
            loadData();
        } catch { message.error(t('warehouse.msg.add_location_error')); }
    };

    const handleGenerateLocations = async (values) => {
        try {
            const res = await generateLocations(selectedWarehouseId, values);
            message.success(res.message);
            setIsLocationModalOpen(false);
            formGenerate.resetFields();
            loadData();
        } catch (error) {
            message.error(t('warehouse.msg.generate_error') + ": " + (error.response?.data || error.message));
        }
    };

    // --- HÀM MỞ MODAL QR CODE ---
    const handleOpenQrModal = (code) => {
        setSelectedLocationCode(code);
        setIsQrModalOpen(true);
    };

    // --- 🔥 HÀM XỬ LÝ IN QR CODE (DÙNG IFRAME ẨN - BẤT TỬ) 🔥 ---
    const handlePrintQr = () => {
        // 1. Tìm thẻ Canvas trong vùng chứa QR
        const canvas = document.getElementById('qr-code-container')?.querySelector('canvas');
        
        if (!canvas) {
            message.error(t('common.error') || "Không tìm thấy mã QR để in!");
            return;
        }

        // 2. Chuyển Canvas thành link ảnh (Base64)
        const imgUrl = canvas.toDataURL("image/png");

        // 3. Tạo một iframe ẩn (nếu chưa có) để làm "máy in"
        let iframe = document.getElementById('print-iframe');
        if (!iframe) {
            iframe = document.createElement('iframe');
            iframe.id = 'print-iframe';
            // Giấu iframe đi
            iframe.style.position = 'absolute';
            iframe.style.width = '0px';
            iframe.style.height = '0px';
            iframe.style.border = 'none';
            document.body.appendChild(iframe);
        }

        // 4. Viết nội dung HTML vào iframe
        const doc = iframe.contentWindow.document;
        doc.open();
        doc.write(`
            <html>
                <head>
                    <title>In Mã QR - ${selectedLocationCode}</title>
                    <style>
                        body { 
                            display: flex; 
                            flex-direction: column; 
                            align-items: center; 
                            justify-content: center; 
                            font-family: Arial, sans-serif;
                            height: 100vh;
                            margin: 0;
                        }
                        .qr-box {
                            border: 2px solid #000;
                            padding: 30px;
                            text-align: center;
                            border-radius: 12px;
                        }
                        img { 
                            width: 300px; 
                            height: 300px; 
                            display: block; 
                            margin-bottom: 15px;
                        }
                        h1 { 
                            margin: 0; 
                            font-size: 36px; 
                            font-weight: bold; 
                            color: #000;
                        }
                        p { margin-top: 5px; color: #666; font-size: 14px; }
                    </style>
                </head>
                <body>
                    <div class="qr-box">
                        <img src="${imgUrl}" />
                        <h1>${selectedLocationCode}</h1>
                        <p>Warehouse Management System</p>
                    </div>
                </body>
            </html>
        `);
        doc.close();

        // 5. Ra lệnh in sau 0.5 giây (để ảnh kịp hiện lên)
        iframe.contentWindow.focus();
        setTimeout(() => {
            iframe.contentWindow.print();
        }, 500);
    };

    const locationColumns = [
        {
            title: t('col.code'),
            dataIndex: 'code',
            render: (text) => (
                <Tooltip title={t('warehouse.tooltip.view_qr')}>
                    <Tag
                        color="blue"
                        style={{ fontSize: 14, cursor: 'pointer' }}
                        onClick={() => handleOpenQrModal(text)}
                    >
                        <QrcodeOutlined /> {text}
                    </Tag>
                </Tooltip>
            )
        },
        { title: t('col.zone'), dataIndex: 'zone' },
        { title: t('col.shelf'), dataIndex: 'shelf' },
        { title: t('col.level'), dataIndex: 'level' },
        {
            title: t('col.status'),
            dataIndex: 'status',
            render: (status) => (
                <Tag color={status === 'Occupied' ? 'red' : 'green'}>
                    {status === 'Occupied' ? t('msg.occupied') : t('msg.empty')}
                </Tag>
            )
        }
    ];

    return (
        <div style={{ padding: 24, minHeight: '100vh', background: token.colorBgLayout }}>

            <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-bold m-0" style={{ color: token.colorText }}>
                    🏭 {t('warehouse.title')}
                </h2>
                <Button type="primary" icon={<PlusOutlined />} onClick={() => setIsWarehouseModalOpen(true)}>
                    {t('btn.add_warehouse')}
                </Button>
            </div>

            {loading ? <p style={{ color: token.colorText }}>{t('common.loading')}</p> : (
                <Collapse defaultActiveKey={['0']} size="large">
                    {warehouses.map((wh, index) => (
                        <Panel
                            header={<span style={{ fontWeight: 'bold', fontSize: 16 }}><HomeOutlined /> {wh.name}</span>}
                            key={index}
                            extra={
                                <Button size="small" type="primary" ghost icon={<AppstoreAddOutlined />} onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedWarehouseId(wh.id);
                                    setIsLocationModalOpen(true);
                                }}>{t('btn.config_shelf')}</Button>
                            }
                        >
                            <p style={{ color: token.colorTextSecondary, marginBottom: 10 }}>
                                📍 {t('label.address')}: <b><LocationMap warehouse={wh} /> {wh.address}</b>
                            </p>

                            {wh.locations && wh.locations.length > 0 ? (
                                <Table
                                    dataSource={wh.locations}
                                    columns={locationColumns}
                                    rowKey="id"
                                    pagination={{ pageSize: 5 }}
                                    size="small"
                                    bordered
                                />
                            ) : (
                                <Empty description={t('empty_data')} />
                            )}
                        </Panel>
                    ))}
                </Collapse>
            )}

            {/* --- MODAL TẠO KHO --- */}
            <Modal
                title={t('modal.create_wh_title')}
                open={isWarehouseModalOpen}
                onCancel={() => setIsWarehouseModalOpen(false)}
                footer={null}
                width={800}
                style={{ top: 20 }}
            >
                <Form form={formWarehouse} layout="vertical" onFinish={handleCreateWarehouse}>
                    <Row gutter={16}>
                        <Col span={12}><Form.Item label={t('label.wh_name')} name="name" rules={[{ required: true }]}><Input /></Form.Item></Col>
                        <Col span={12}><Form.Item label={t('label.manager')} name="managerName"><Input /></Form.Item></Col>
                    </Row>
                    <Row gutter={16}>
                        <Col span={8}>
                            <Form.Item label={t('warehouse.label.province')} name="province" rules={[{ required: true }]}>
                                <Select onChange={handleProvinceChange} showSearch optionFilterProp="children">
                                    {provinces.map(p => <Option key={p.id} value={p.full_name}>{p.full_name}</Option>)}
                                </Select>
                            </Form.Item>
                        </Col>
                        <Col span={8}>
                            <Form.Item label={t('warehouse.label.district')} name="district" rules={[{ required: true }]}>
                                <Select onChange={handleDistrictChange} disabled={!districts.length} showSearch optionFilterProp="children">
                                    {districts.map(d => <Option key={d.id} value={d.full_name}>{d.full_name}</Option>)}
                                </Select>
                            </Form.Item>
                        </Col>
                        <Col span={8}>
                            <Form.Item label={t('warehouse.label.ward')} name="ward" rules={[{ required: true }]}>
                                <Select onChange={updateMap} disabled={!wards.length} showSearch optionFilterProp="children">
                                    {wards.map(w => <Option key={w.id} value={w.full_name}>{w.full_name}</Option>)}
                                </Select>
                            </Form.Item>
                        </Col>
                    </Row>
                    <Form.Item label={t('warehouse.label.street')} name="street" rules={[{ required: true }]}>
                        <Input onBlur={updateMap} />
                    </Form.Item>

                    <div style={{
                        marginTop: 10, marginBottom: 20, height: 250, width: '100%',
                        border: `1px solid ${token.colorBorder}`,
                        borderRadius: token.borderRadiusLG,
                        overflow: 'hidden'
                    }}>
                        {mapAddress ? (
                            <iframe title="Map" width="100%" height="100%" frameBorder="0" scrolling="no" src={`https://maps.google.com/maps?q=${encodeURIComponent(mapAddress)}&t=&z=15&ie=UTF8&iwloc=&output=embed`}></iframe>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', backgroundColor: token.colorFillAlter, color: token.colorTextDescription }}>
                                <EnvironmentOutlined style={{ fontSize: 24, marginBottom: 10 }} /> <span>Bản đồ sẽ hiện khi có địa chỉ</span>
                            </div>
                        )}
                    </div>
                    <Button type="primary" htmlType="submit" block size="large">{t('btn.finish_create')}</Button>
                </Form>
            </Modal>

            {/* --- MODAL CẤU HÌNH (ADD/GENERATE) --- */}
            <Modal
                title={t('modal.config_title')}
                open={isLocationModalOpen}
                onCancel={() => setIsLocationModalOpen(false)}
                footer={null}
                width={600}
            >
                <Tabs defaultActiveKey="2" items={[
                    {
                        key: '1',
                        label: t('warehouse.tabs.manual'),
                        children: (
                            <Form form={formLocation} layout="vertical" onFinish={handleAddLocation}>
                                <Form.Item label={t('col.code')} name="code" rules={[{ required: true }]}><Input placeholder="A-01-02" /></Form.Item>
                                <div className="grid grid-cols-3 gap-2">
                                    <Form.Item label={t('col.zone')} name="zone"><Input placeholder="A" /></Form.Item>
                                    <Form.Item label={t('col.shelf')} name="shelf"><Input placeholder="01" /></Form.Item>
                                    <Form.Item label={t('col.level')} name="level"><Input placeholder="02" /></Form.Item>
                                </div>
                                <Button type="dashed" htmlType="submit" block>{t('btn.save_location')}</Button>
                            </Form>
                        )
                    },
                    {
                        key: '2',
                        label: <span><ThunderboltOutlined /> {t('warehouse.tabs.auto')}</span>,
                        children: (
                            <Form form={formGenerate} layout="vertical" onFinish={handleGenerateLocations} initialValues={{ shelfFrom: 1, shelfTo: 5, levelFrom: 1, levelTo: 3 }}>
                                <Alert
                                    message={t('warehouse.alert.auto_gen_title')}
                                    description={t('warehouse.alert.auto_gen_desc')}
                                    type="info" showIcon className="mb-4"
                                />

                                <Form.Item label={`${t('col.zone')} (Zone)`} name="zone" rules={[{ required: true }]}>
                                    <Input placeholder="VD: A, B, C..." size="large" style={{ fontWeight: 'bold' }} />
                                </Form.Item>

                                <div style={{
                                    padding: 16, borderRadius: token.borderRadiusLG, marginBottom: 16,
                                    border: `1px dashed ${token.colorBorder}`, backgroundColor: token.colorFillAlter
                                }}>
                                    <Row gutter={16} align="middle">
                                        <Col span={6} className="text-right font-bold" style={{ color: token.colorText }}>{t('warehouse.label.shelf_range')}:</Col>
                                        <Col span={8}><Form.Item name="shelfFrom" className="mb-0"><InputNumber min={1} className="w-full" /></Form.Item></Col>
                                        <Col span={2} className="text-center" style={{ color: token.colorText }}>→</Col>
                                        <Col span={8}><Form.Item name="shelfTo" className="mb-0"><InputNumber min={1} className="w-full" /></Form.Item></Col>
                                    </Row>
                                    <div className="h-4"></div>
                                    <Row gutter={16} align="middle">
                                        <Col span={6} className="text-right font-bold" style={{ color: token.colorText }}>{t('warehouse.label.level_range')}:</Col>
                                        <Col span={8}><Form.Item name="levelFrom" className="mb-0"><InputNumber min={1} className="w-full" /></Form.Item></Col>
                                        <Col span={2} className="text-center" style={{ color: token.colorText }}>→</Col>
                                        <Col span={8}><Form.Item name="levelTo" className="mb-0"><InputNumber min={1} className="w-full" /></Form.Item></Col>
                                    </Row>
                                </div>

                                <Button type="primary" htmlType="submit" block size="large" icon={<ThunderboltOutlined />}>
                                    {t('btn.generate')}
                                </Button>
                            </Form>
                        )
                    }
                ]} />
            </Modal>

            {/* --- 🔥 MODAL CHI TIẾT QR CODE (FINAL FIX) 🔥 --- */}
            <Modal
                title={<span><QrcodeOutlined /> {t('warehouse.modal.qr_detail')}: <Tag color="blue">{selectedLocationCode}</Tag></span>}
                open={isQrModalOpen}
                onCancel={() => setIsQrModalOpen(false)}
                footer={[
                    <Button key="print" type="primary" icon={<PrinterOutlined />} onClick={handlePrintQr}>{t('btn.print')}</Button>,
                    <Button key="delete" danger icon={<DeleteOutlined />}>{t('btn.delete')}</Button>,
                    <Button key="close" onClick={() => setIsQrModalOpen(false)}>{t('btn.close')}</Button>
                ]}
                centered
            >
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '20px 0' }}>
                    <p style={{ marginBottom: 15, color: token.colorText }}>{t('msg.scan_qr')}</p>

                    <div id="qr-code-container" style={{
                        padding: '16px',
                        background: '#ffffff',
                        borderRadius: '8px',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                        display: 'inline-block',
                    }}>
                        <QRCode
                            value={selectedLocationCode || '-'}
                            type="canvas"
                            size={200}
                            color="#000000"
                            style={{ backgroundColor: '#ffffff' }}
                            bordered={false}
                        />
                    </div>

                    <h1 style={{ marginTop: 20, marginBottom: 0, color: token.colorText }}>{selectedLocationCode}</h1>
                    <div style={{ marginTop: 10, color: token.colorTextSecondary }}>
                        <span className="opacity-70">{t('msg.empty_slot')}</span>
                    </div>
                </div>
            </Modal>
        </div>
    );
};

export default WarehousePage;