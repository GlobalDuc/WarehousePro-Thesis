/* eslint-disable react-hooks/exhaustive-deps */
import { useEffect, useState, useMemo } from 'react';
import {
    Card, Tag, Tooltip, Empty, Button, Modal, List, Avatar, InputNumber,
    Select, message, Form, QRCode, theme, Spin, Typography, Tabs, Statistic, Grid, Row, Col
} from 'antd';
import {
    InboxOutlined, SwapOutlined, DeleteOutlined, FileImageOutlined,
    PrinterOutlined, MinusCircleOutlined,
    HistoryOutlined, CheckCircleOutlined, EnvironmentOutlined
} from '@ant-design/icons';
import { getLocationInventory, transferStock, deleteLocation, getWarehouses } from '../../services/warehouseService';
import { useTranslation } from 'react-i18next';

const { Option } = Select;
const { Text, Title } = Typography;
const { useBreakpoint } = Grid;

const LocationMap = ({ warehouse, onRefresh }) => {
    const { token } = theme.useToken();
    const { t } = useTranslation();
    const screens = useBreakpoint();

    // --- 1. NHÓM DỮ LIỆU ---
    const groupedLocations = useMemo(() => {
        if (!warehouse?.locations) return {};
        const groups = {};
        warehouse.locations.forEach(loc => {
            const zone = loc.zone || 'Unzoned';
            const shelf = loc.shelf || 'Unisolated';
            if (!groups[zone]) groups[zone] = {};
            if (!groups[zone][shelf]) groups[zone][shelf] = [];
            groups[zone][shelf].push(loc);
        });
        return groups;
    }, [warehouse]);

    // --- 2. STATES ---
    const [selectedLocation, setSelectedLocation] = useState(null);
    const [inventory, setInventory] = useState([]);
    const [loadingInventory, setLoadingInventory] = useState(false);
    const [isDetailOpen, setIsDetailOpen] = useState(false);

    // Action States
    const [transferMode, setTransferMode] = useState(null);
    const [targetLocationId, setTargetLocationId] = useState(null);
    const [actionQty, setActionQty] = useState(1);

    const [allWarehouses, setAllWarehouses] = useState([]);

    useEffect(() => {
        getWarehouses().then(setAllWarehouses).catch(console.error);
    }, []);

    // --- 3. QR CODE LINK ---
    const qrValue = useMemo(() => {
        if (!selectedLocation) return '-';
        const baseUrl = window.location.origin;
        return `${baseUrl}/warehouse/scan?code=${selectedLocation.code}`;
    }, [selectedLocation]);

    // --- 4. HANDLERS ---
    const handleLocationClick = async (loc) => {
        setSelectedLocation(loc);
        setLoadingInventory(true);
        setIsDetailOpen(true);
        setTransferMode(null);
        try {
            const data = await getLocationInventory(loc.id);
            setInventory(data);
        } catch {
            message.error(t('loc_map.msg.load_error'));
        } finally {
            setLoadingInventory(false);
        }
    };

    const refreshInventory = async () => {
        setLoadingInventory(true);
        try {
            const data = await getLocationInventory(selectedLocation.id);
            setInventory(data);
            if (onRefresh) onRefresh();
        } finally {
            setLoadingInventory(false);
        }
    };

    // Hàm xuất nhanh (giữ lại để demo nếu cần, hoặc xóa nốt nếu muốn clean)
    const handleQuickOutbound = () => message.success(t('loc_map.msg.sim_outbound', { qty: actionQty }));

    const handleTransfer = async () => {
        if (!targetLocationId) return message.error(t('loc_map.msg.select_target'));
        try {
            await transferStock({
                productId: transferMode.productId,
                quantity: actionQty,
                fromLocationId: selectedLocation.id,
                toLocationId: targetLocationId,
                note: "Smart Transfer via QR Scan"
            });
            message.success(t('loc_map.msg.transfer_success'));
            setTransferMode(null);
            refreshInventory();
        } catch (err) {
            message.error(err.response?.data || t('common.error'));
        }
    };

    const handleDeleteLocation = async () => {
        Modal.confirm({
            title: t('loc_map.modal.delete_title'),
            content: t('loc_map.modal.delete_confirm'),
            okText: t('btn.delete'),
            okType: 'danger',
            cancelText: t('btn.cancel'),
            onOk: async () => {
                try {
                    await deleteLocation(selectedLocation.id);
                    message.success(t('common.deleted'));
                    setIsDetailOpen(false);
                    if (onRefresh) onRefresh();
                } catch (err) { message.error(t('loc_map.msg.delete_error' + err)); }
            }
        });
    };

    const handlePrintQR = () => {
        const canvas = document.getElementById('location-qr-canvas')?.querySelector('canvas');
        if (!canvas) return;
        const imgUrl = canvas.toDataURL("image/png");
        let iframe = document.getElementById('print-iframe-map');
        if (!iframe) {
            iframe = document.createElement('iframe');
            iframe.id = 'print-iframe-map';
            iframe.style.display = 'none';
            document.body.appendChild(iframe);
        }
        const doc = iframe.contentWindow.document;
        doc.open();
        doc.write(`<html><body style="display:flex;justify-content:center;align-items:center;height:100vh;flex-direction:column;font-family:sans-serif">
            <div style="border:3px solid #000;padding:20px;text-align:center;border-radius:15px;width:300px">
                <img src="${imgUrl}" width="100%" style="display:block;margin-bottom:15px"/>
                <h1 style="margin:0;font-size:36px;font-weight:900">${selectedLocation?.code}</h1>
                <p style="font-size:16px;margin:10px 0">${t('loc_map.print_note')}</p>
            </div>
        </body></html>`);
        doc.close();
        iframe.contentWindow.focus();
        setTimeout(() => iframe.contentWindow.print(), 500);
    };

    // --- 5. TABS CONTENT (ĐÃ XÓA INBOUND) ---
    const tabItems = [
        {
            key: '1',
            label: <span><InboxOutlined /> {t('loc_map.tab.stock')} ({inventory.reduce((a, b) => a + b.quantity, 0)})</span>,
            children: (
                <List
                    itemLayout="horizontal"
                    dataSource={inventory}
                    loading={loadingInventory}
                    locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('msg.empty_slot')} /> }}
                    renderItem={(item) => (
                        <List.Item actions={[
                            <Button size="small" type="text" style={{ color: '#faad14' }} icon={<SwapOutlined />} onClick={() => setTransferMode(item)}>{t('btn.transfer')}</Button>,
                            <Button size="small" type="text" danger icon={<MinusCircleOutlined />} onClick={() => handleQuickOutbound(item)}>{t('btn.outbound')}</Button>
                        ]}>
                            <List.Item.Meta
                                avatar={<Avatar src={item.productImage} shape="square" size={40} icon={<FileImageOutlined />} style={{ background: token.colorFillAlter }} />}
                                title={<Text strong>{item.productName}</Text>}
                                description={<Tag color="cyan">{item.productSku}</Tag>}
                            />
                            <div style={{ fontWeight: 'bold', color: token.colorPrimary, fontSize: 16 }}>{item.quantity}</div>
                        </List.Item>
                    )}
                />
            )
        },
        // ❌ TAB SỐ 2 (NHẬP NHANH) ĐÃ BỊ LOẠI BỎ
        { 
            key: '3', 
            label: <span><HistoryOutlined /> {t('loc_map.tab.history')}</span>, 
            children: <Empty description={t('common.no_data')} /> 
        }
    ];

    return (
        <div style={{ padding: screens.xs ? 10 : 20, background: token.colorFillAlter, borderRadius: token.borderRadiusLG }}>

            {/* HEADER ĐỊA CHỈ */}
            <div style={{
                marginBottom: 20, paddingBottom: 15, borderBottom: `1px dashed ${token.colorBorder}`,
                display: 'flex', alignItems: 'center', gap: 12
            }}>
                <EnvironmentOutlined style={{ fontSize: 24, color: '#ff4d4f' }} />
                <div>
                    <div style={{ fontSize: 12, color: token.colorTextSecondary, textTransform: 'uppercase', fontWeight: 'bold' }}>
                        {t('label.address')}
                    </div>
                    <div style={{ fontSize: 16, fontWeight: 600, color: token.colorText }}>
                        {warehouse?.address || <span style={{ fontStyle: 'italic', color: token.colorTextDescription }}>{t('msg.no_address')}</span>}
                    </div>
                </div>
            </div>

            {Object.keys(groupedLocations).length === 0 && <Empty description={t('loc_map.msg.no_config')} />}

            {/* --- MAP VISUALIZATION --- */}
            {Object.keys(groupedLocations).sort().map(zone => (
                <Card
                    key={zone}
                    title={<span style={{ color: token.colorPrimary, fontWeight: '900' }}>{t('col.zone').toUpperCase()} {zone}</span>}
                    size="small"
                    style={{ marginBottom: 16, borderLeft: `4px solid ${token.colorPrimary}` }}
                    bodyStyle={{ padding: screens.xs ? 8 : 16 }}
                >
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
                        {Object.keys(groupedLocations[zone]).sort().map(shelf => (
                            <div key={shelf} style={{
                                background: token.colorBgContainer, padding: 8, borderRadius: 6, border: `1px solid ${token.colorBorder}`,
                                flex: '1 1 auto', minWidth: 100
                            }}>
                                <div style={{ textAlign: 'center', fontWeight: 'bold', color: token.colorTextSecondary, marginBottom: 5, fontSize: 12 }}>
                                    {t('col.shelf').toUpperCase()} {zone}-{shelf}
                                </div>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(60px, 1fr))', gap: 4 }}>
                                    {groupedLocations[zone][shelf].sort((a, b) => a.level.localeCompare(b.level)).map(loc => (
                                        <Tooltip key={loc.id} title={!screens.xs ? `${t('col.status')}: ${loc.status}` : ''} trigger={screens.xs ? [] : 'hover'}>
                                            <div
                                                onClick={() => handleLocationClick(loc)}
                                                style={{
                                                    cursor: 'pointer',
                                                    background: loc.status === 'Occupied' ? '#ffccc7' : token.colorSuccessBg,
                                                    color: loc.status === 'Occupied' ? '#a8071a' : token.colorSuccessText,
                                                    border: `1px solid ${loc.status === 'Occupied' ? '#ffa39e' : token.colorSuccessBorder}`,
                                                    borderRadius: 4, padding: '4px 0', textAlign: 'center', fontWeight: 'bold',
                                                    fontSize: loc.code.length > 6 ? 10 : 12
                                                }}
                                            >
                                                {loc.code}
                                            </div>
                                        </Tooltip>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </Card>
            ))}

            {/* --- MODAL CHI TIẾT (KHI BẤM TỪ MAP) --- */}
            <Modal title={null} open={isDetailOpen} onCancel={() => setIsDetailOpen(false)} width={800} style={{ top: screens.xs ? 0 : 20, maxWidth: '100vw', margin: 0, padding: 0 }} centered footer={null} bodyStyle={{ padding: 0, height: screens.xs ? '100vh' : 'auto', overflowY: 'auto' }}>
                <Row style={{ height: '100%' }}>
                    {/* CỘT TRÁI */}
                    <Col xs={24} md={9} style={{ background: token.colorFillAlter, borderRight: !screens.xs ? `1px solid ${token.colorSplit}` : 'none', padding: 20, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                        {screens.xs && <Button style={{ position: 'absolute', right: 10, top: 10 }} type="text" onClick={() => setIsDetailOpen(false)}>X</Button>}
                        <div style={{ fontSize: 16, fontWeight: 'bold', color: token.colorPrimary, marginBottom: 10 }}>{t('loc_map.hub_title')}</div>

                        {/* KHUNG QR CODE */}
                        <div id="location-qr-canvas" style={{ background: '#fff', padding: 8, borderRadius: 10, border: `1px solid ${token.colorBorder}`, marginBottom: 10 }}>
                            <QRCode
                                value={qrValue}
                                size={140}
                                type="canvas"
                                color="#000000"
                                style={{ backgroundColor: '#ffffff' }}
                            />
                        </div>
                        <Title level={3} style={{ margin: 0, color: token.colorText }}>{selectedLocation?.code}</Title>

                        <Tag color={selectedLocation?.status === 'Occupied' ? 'red' : 'green'} style={{ marginTop: 5 }}>
                            {selectedLocation?.status === 'Occupied' ? t('msg.occupied') : t('msg.empty')}
                        </Tag>

                        <div style={{ marginTop: 15, width: '100%', display: 'flex', gap: 10 }}>
                            <Button style={{ flex: 1 }} icon={<PrinterOutlined />} onClick={handlePrintQR}>{t('btn.print_qr')}</Button>
                            <Button style={{ flex: 1 }} danger icon={<DeleteOutlined />} onClick={handleDeleteLocation}>{t('btn.delete')}</Button>
                        </div>
                    </Col>

                    {/* CỘT PHẢI */}
                    <Col xs={24} md={15} style={{ display: 'flex', flexDirection: 'column', height: '100%', background: token.colorBgContainer }}>
                        <div style={{ padding: '10px 20px', borderBottom: `1px solid ${token.colorSplit}`, display: 'flex', justifyContent: 'space-between' }}>
                            <Statistic title={t('label.products')} value={inventory.length} valueStyle={{ fontSize: 18, color: token.colorText }} />
                            <Statistic title={t('label.total_stock')} value={inventory.reduce((a, b) => a + b.quantity, 0)} prefix={<CheckCircleOutlined />} valueStyle={{ fontSize: 18, color: token.colorSuccess }} />
                        </div>
                        <div style={{ flex: 1, padding: '0 20px', minHeight: 300 }}>
                            {transferMode ? (
                                <div style={{ paddingTop: 20 }}>
                                    <div style={{ marginBottom: 15, fontWeight: 'bold', color: token.colorPrimary }}><SwapOutlined /> {t('loc_map.transfer_title')}: {transferMode.productName}</div>
                                    <Form layout="vertical">
                                        <Form.Item label={t('loc_map.label.target_loc')}>
                                            <Select showSearch placeholder={t('loc_map.placeholder.search_loc')} size="large" onChange={setTargetLocationId} style={{ width: '100%' }} filterOption={(input, option) => (option?.label ?? '').toLowerCase().includes(input.toLowerCase())}>
                                                {allWarehouses.map(wh => (<Select.OptGroup key={wh.id} label={wh.name}>{wh.locations?.filter(l => l.id !== selectedLocation.id).map(l => (<Option key={l.id} value={l.id} label={l.code}>{l.code}</Option>))}</Select.OptGroup>))}
                                            </Select>
                                        </Form.Item>
                                        <Form.Item label={t('loc_map.label.qty')}><InputNumber min={1} max={transferMode.quantity} value={actionQty} onChange={setActionQty} size="large" style={{ width: '100%' }} /></Form.Item>
                                        <div style={{ display: 'flex', gap: 10 }}><Button size="large" block onClick={() => setTransferMode(null)}>{t('btn.cancel')}</Button><Button type="primary" size="large" block icon={<SwapOutlined />} onClick={handleTransfer}>{t('btn.confirm_transfer')}</Button></div>
                                    </Form>
                                </div>
                            ) : (<Tabs defaultActiveKey="1" items={tabItems} />)}
                        </div>
                    </Col>
                </Row>
            </Modal>
        </div>
    );
};

export default LocationMap;