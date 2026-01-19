/* eslint-disable no-undef */
import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { HubConnectionBuilder } from '@microsoft/signalr'; 
import { 
    Spin, Result, Button, Card, Tag, List, Avatar, Tabs, Badge, 
    message, Empty
} from 'antd';
import { 
    ArrowLeftOutlined, QrcodeOutlined, CloudSyncOutlined, InboxOutlined, 
    CheckCircleOutlined, ImportOutlined, ExportOutlined, FileImageOutlined 
} from '@ant-design/icons';

import { 
    getLocationByCode, getLocationInventory, 
    getTasksByLocation, executeTask, createDummyTask
} from '../services/warehouseService';

const ScanLocationPage = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const code = searchParams.get('code');
    
    // State
    const [loading, setLoading] = useState(true);
    const [locationData, setLocationData] = useState(null);
    const [inventory, setInventory] = useState([]);
    const [tasks, setTasks] = useState([]);       
    const [processingId, setProcessingId] = useState(null); 

    // 1. SIGNALR SETUP (Real-time)
    useEffect(() => {
        const connection = new HubConnectionBuilder()
            .withUrl("https://localhost:7261/hubs/inventory") 
            .withAutomaticReconnect()
            .build();

        connection.start()
            .then(() => console.log('SignalR Connected'))
            .catch(err => console.error('SignalR Connection Error: ', err));

        connection.on("ReceiveUpdate", (msg) => {
            console.log("Realtime update:", msg);
            message.info("Data updated!");
            fetchData(false);
        });

        return () => {
            connection.off("ReceiveUpdate");
            connection.stop();
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // 2. FETCH DATA (DEBUG MODE)
    const fetchData = async (showLoading = true) => {
        if (!code) return;
        
        console.log("--- START FETCHING ---");
        console.log("Scanning Code:", code);

        if (showLoading) setLoading(true);
        try {
            // Step 1: Get Location Info
            const loc = await getLocationByCode(code.trim());
            console.log("API Response (Location):", loc);

            setLocationData(loc);

            // Check ID (Handle both 'id' and 'Id')
            const locationId = loc?.id || loc?.Id;

            if (locationId) {
                console.log("Location found, fetching details for ID:", locationId);
                
                // Step 2: Get Inventory and Tasks
                const [invData, taskData] = await Promise.all([
                    getLocationInventory(locationId),
                    getTasksByLocation(locationId)
                ]);

                console.log("Inventory Data:", invData);
                console.log("Tasks Data:", taskData);

                setInventory(invData);
                setTasks(taskData);
            } else {
                console.warn("Location object returned but NO ID found. Check API response structure.");
            }
        } catch (error) {
            console.error("CRITICAL ERROR in fetchData:", error);
            // If error is 404, set locationData to null so UI shows "Not Found"
            // If error is 500, it also likely ends up here.
            setLocationData(null);
        } finally {
            if (showLoading) setLoading(false);
        }
    };

    useEffect(() => { fetchData(); }, [code]);

    // 3. EXECUTE TASK
    const handleExecute = async (task) => {
        try {
            setProcessingId(task.id);
            await executeTask(task.id);
            message.success("Task Completed!");
            // SignalR should trigger reload, but we force one just in case
            fetchData(false); 
        } catch (error) {
            const errorMsg = error.response?.data?.message || error.message || "Failed";
            message.error("Error: " + errorMsg);
        } finally {
            setProcessingId(null);
        }
    };

    // 4. TEST BUTTON
    const handleTestCreate = async () => {
        if(!locationData) return;
        // REPLACE THIS WITH A REAL PRODUCT ID FROM YOUR DATABASE
        const FAKE_PRODUCT_ID = "YOUR_REAL_PRODUCT_GUID_HERE"; 
        const locationId = locationData.id || locationData.Id;

        await createDummyTask({
            type: 'IMPORT',
            productId: FAKE_PRODUCT_ID,
            locationId: locationId,
            quantity: 5,
            status: 'PENDING'
        });
        message.success("Dummy task created from Admin");
    };

    // --- RENDER ---
    if (loading) return <Spin size="large" style={{ display: 'block', margin: '50px auto' }} />;
    
    // UI for Not Found
    if (!locationData) return (
        <Result 
            status="error" 
            title="Location Not Found" 
            subTitle={`Code scanned: ${code}`} 
            extra={<Button onClick={() => navigate('/')}>Exit</Button>} 
        />
    );

    return (
        <div style={{ minHeight: '100vh', background: '#f5f7fa', paddingBottom: 20 }}>
            {/* HEADER */}
            <div style={{ background: '#fff', padding: 15, borderBottom: '1px solid #e8e8e8' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/')}>Exit</Button>
                    <Tag color="geekblue" style={{ fontSize: 14, padding: '4px 10px' }}><QrcodeOutlined /> {code}</Tag>
                </div>
                <div style={{ textAlign: 'center', marginTop: 10 }}>
                    <h2 style={{ margin: 0, color: '#1890ff' }}>{locationData.code}</h2>
                    <span style={{ color: '#888' }}>
                        {locationData.zone} - {locationData.shelf} - {locationData.level}
                    </span>
                    <br/>
                    {locationData.status === 'Occupied' 
                        ? <Tag color="orange">Occupied</Tag> 
                        : <Tag color="green">Empty</Tag>
                    }
                </div>
            </div>

            {/* TABS */}
            <Tabs defaultActiveKey="1" centered style={{ marginTop: 15, background: '#fff', padding: '0 10px' }}>
                
                {/* TAB 1: TASKS */}
                <Tabs.TabPane 
                    tab={<Badge count={tasks.length} offset={[10, 0]}><span><CloudSyncOutlined /> Tasks</span></Badge>} 
                    key="1"
                >
                    <div style={{ padding: '10px 0', minHeight: 300 }}>
                        {tasks.length === 0 ? (
                            <Empty description="No tasks available">
                                <Button type="dashed" onClick={handleTestCreate}>+ Test: Assign Task</Button>
                            </Empty>
                        ) : (
                            <List
                                dataSource={tasks}
                                renderItem={item => (
                                    <Card 
                                        style={{ 
                                            marginBottom: 15, 
                                            borderLeft: `5px solid ${item.type === 'IMPORT' ? '#52c41a' : '#faad14'}`,
                                            borderRadius: 8
                                        }}
                                        bodyStyle={{ padding: 12 }}
                                    >
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                                            <div style={{ display: 'flex', gap: 12 }}>
                                                <Avatar shape="square" size={60} src={item.productImage} icon={<FileImageOutlined />} />
                                                <div>
                                                    <Tag color={item.type === 'IMPORT' ? 'success' : 'warning'}>
                                                        {item.type === 'IMPORT' ? <ImportOutlined/> : <ExportOutlined/>} {item.type === 'IMPORT' ? 'IMPORT' : 'EXPORT'}
                                                    </Tag>
                                                    <div style={{ fontWeight: 'bold', fontSize: 16, marginTop: 5 }}>{item.productName}</div>
                                                    <div style={{ color: '#888' }}>{item.productSku}</div>
                                                </div>
                                            </div>
                                            <div style={{ textAlign: 'right' }}>
                                                <div style={{ fontSize: 22, fontWeight: 'bold', color: item.type === 'IMPORT' ? '#52c41a' : '#faad14' }}>
                                                    {item.quantity}
                                                </div>
                                            </div>
                                        </div>
                                        
                                        <Button 
                                            type="primary" block 
                                            icon={<CheckCircleOutlined />} 
                                            loading={processingId === item.id}
                                            style={{ 
                                                marginTop: 15, 
                                                height: 40,
                                                background: item.type === 'IMPORT' ? '#52c41a' : '#faad14',
                                                borderColor: item.type === 'IMPORT' ? '#52c41a' : '#faad14'
                                            }}
                                            onClick={() => handleExecute(item)}
                                        >
                                            COMPLETE
                                        </Button>
                                    </Card>
                                )}
                            />
                        )}
                    </div>
                </Tabs.TabPane>

                {/* TAB 2: INVENTORY */}
                <Tabs.TabPane tab={<span><InboxOutlined /> Inventory ({inventory.length})</span>} key="2">
                    <List
                        style={{ padding: '10px 0' }}
                        dataSource={inventory}
                        renderItem={item => (
                            <Card size="small" style={{ marginBottom: 8, borderRadius: 8 }}>
                                <List.Item.Meta
                                    avatar={<Avatar shape="square" src={item.productImage} icon={<FileImageOutlined />} />}
                                    title={item.productName}
                                    description={<Tag>{item.productSku}</Tag>}
                                />
                                <div style={{ position: 'absolute', right: 15, top: 15, textAlign: 'right' }}>
                                    <div style={{ fontSize: 18, fontWeight: 'bold', color: '#1890ff' }}>{item.quantity}</div>
                                    <div style={{ fontSize: 10, color: '#999' }}>Stock</div>
                                </div>
                            </Card>
                        )}
                    />
                </Tabs.TabPane>
            </Tabs>
        </div>
    );
};

export default ScanLocationPage;