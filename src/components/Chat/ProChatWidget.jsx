/* eslint-disable no-unused-vars */
/* eslint-disable react-hooks/exhaustive-deps */
import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
    Button, Input, Menu, Avatar, Drawer, Grid, Tag, Badge, Empty, Spin,
    Modal, message, Tooltip, Typography, Card, Statistic, Table,
    Form, Select, InputNumber, Popconfirm, List
} from 'antd';
import {
    SendOutlined, TeamOutlined, CloseOutlined, LockOutlined,
    UserOutlined, MenuOutlined, MinusOutlined,
    PlusOutlined, UserAddOutlined, FileTextOutlined, RobotOutlined,
    AudioOutlined, AudioMutedOutlined,
    ArrowUpOutlined, ArrowDownOutlined,
    BarChartOutlined, TableOutlined, CopyOutlined, LinkOutlined,
    CheckCircleOutlined, ImportOutlined, ExportOutlined,
    InfoCircleOutlined, DeleteOutlined
} from '@ant-design/icons';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { HubConnectionBuilder, LogLevel } from '@microsoft/signalr';
import axiosClient from '../../services/axiosClient';
import { useTheme } from '../../context/ThemeContext';
import { APP_THEME } from '../../config/themeConfig';
import { useNavigate } from 'react-router-dom';
import { processAICommand } from '../../services/aiService';

const { useBreakpoint } = Grid;
const { Text } = Typography;

// ============================================================================
// COMPONENT: DebounceSelect
// ============================================================================
const DebounceSelect = ({ fetchOptions, debounceTimeout = 800, ...props }) => {
    const [fetching, setFetching] = useState(false);
    const [options, setOptions] = useState([]);
    const fetchRef = useRef(0);

    const loadOptions = useMemo(() => {
        const load = (value) => {
            fetchRef.current += 1;
            const fetchId = fetchRef.current;
            setOptions([]);
            setFetching(true);

            fetchOptions(value).then((newOptions) => {
                if (fetchId !== fetchRef.current) return;
                setOptions(newOptions);
                setFetching(false);
            });
        };

        let timeout;
        return (value) => {
            if (timeout) clearTimeout(timeout);
            timeout = setTimeout(() => load(value), debounceTimeout);
        };
    }, [fetchOptions, debounceTimeout]);

    useEffect(() => { loadOptions(''); }, []);

    return (
        <Select
            showSearch
            filterOption={false}
            onSearch={loadOptions}
            notFoundContent={fetching ? <Spin size="small" /> : <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No data" />}
            {...props}
            options={options}
            dropdownStyle={{ zIndex: 10005 }}
        />
    );
};

// ============================================================================
// COMPONENT: AIForm
// ============================================================================
const AIForm = ({ data, onSubmit }) => {
    const [form] = Form.useForm();
    const [dependencies, setDependencies] = useState({});

    const onValuesChange = (changedValues, allValues) => setDependencies(allValues);

    const onFinish = (values) => {
        let command = `${data.actionPrefix} `;
        Object.keys(values).forEach(key => {
            if (key === 'warehouseId') return;
            const val = values[key] !== undefined ? values[key] : '';
            command += `${key}='${val}' `;
        });
        form.resetFields();
        setDependencies({});
        onSubmit(command);
    };

    const fetchAPI = async (endpoint, search, params = {}) => {
        try {
            const queryString = new URLSearchParams({ search, ...params }).toString();
            const res = await axiosClient.get(`${endpoint}?${queryString}`);
            return res.data.map(item => ({ label: item.label, value: item.value }));
        } catch (error) { return []; }
    };

    return (
        <Card size="small" className="w-full max-w-sm border-blue-200 shadow-md mt-2 bg-white dark:bg-[#1f1f1f] dark:border-gray-700">
            <Form form={form} layout="vertical" onFinish={onFinish} onValuesChange={onValuesChange} size="small">
                {data.fields.map((field, idx) => {
                    let extraParams = {};
                    if (field.dependency) {
                        const depValue = dependencies[field.dependency];
                        if (!depValue) {
                            return (
                                <Form.Item key={idx} label={field.label} name={field.name}>
                                    <Select disabled placeholder={`Please select ${field.dependency} first`} />
                                </Form.Item>
                            );
                        }
                        extraParams[field.dependency] = depValue;
                    }
                    return (
                        <Form.Item
                            key={idx}
                            name={field.name}
                            label={<span className="text-xs font-semibold text-gray-500 uppercase">{field.label}</span>}
                            rules={[{ required: field.required, message: 'Required' }]}
                            className="mb-3"
                        >
                            {field.type === 'number' ? (
                                <InputNumber
                                    className="w-full"
                                    placeholder={field.placeholder}
                                    formatter={value => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                                    parser={value => value?.replace(/\$\s?|(,*)/g, '')}
                                />
                            ) : field.type === 'api-select' ? (
                                <DebounceSelect
                                    placeholder={field.placeholder}
                                    fetchOptions={(search) => fetchAPI(field.apiEndpoint, search, extraParams)}
                                    style={{ width: '100%' }}
                                    onChange={() => { if (field.name === 'warehouseId') form.setFieldsValue({ locationName: undefined }); }}
                                />
                            ) : (
                                <Input placeholder={field.placeholder} />
                            )}
                        </Form.Item>
                    );
                })}
                <Button type="primary" htmlType="submit" block icon={<SendOutlined />}>Execute Now</Button>
            </Form>
        </Card>
    );
};

// ============================================================================
// COMPONENT: SidebarContent
// ============================================================================
const SidebarContent = ({ themeStyles, currentRoomId, handleChangeRoom, rooms, isMobile, setIsOpen, isLoading, onOpenCreateGroup, user }) => {
    const isAdmin = user?.role?.toUpperCase() === 'ADMIN' || user?.roles?.includes('Admin');

    return (
        <div style={{ height: '100%', background: themeStyles.sidebarBg, display: 'flex', flexDirection: 'column', borderRight: isMobile ? 'none' : `1px solid ${themeStyles.border}` }}>
            <div style={{ padding: '16px', fontWeight: '700', borderBottom: `1px solid ${themeStyles.border}`, color: themeStyles.text, display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: themeStyles.headerBg }}>
                <span>CHANNELS</span>
                {isAdmin && (
                    <Tooltip title="Create new group">
                        <Button type="primary" size="small" shape="circle" icon={<PlusOutlined />} onClick={onOpenCreateGroup} />
                    </Tooltip>
                )}
            </div>
            <div style={{ flex: 1, overflowY: 'auto' }}>
                {isLoading ? (
                    <div style={{ textAlign: 'center', padding: 20 }}><Spin size="small" /></div>
                ) : rooms.length === 0 ? (
                    <Empty description={<span style={{ color: themeStyles.subText }}>No groups joined</span>} image={Empty.PRESENTED_IMAGE_SIMPLE} />
                ) : (
                    <Menu
                        mode="inline"
                        selectedKeys={[currentRoomId]}
                        style={{ background: 'transparent', border: 'none', color: themeStyles.text }}
                        onClick={(e) => handleChangeRoom(e.key)}
                        items={rooms.map(r => ({
                            key: r.id,
                            icon: r.name === 'AI Assistant' ? <RobotOutlined /> : (r.isSystemDefault ? <TeamOutlined /> : <LockOutlined />),
                            label: r.name,
                            style: { margin: '4px 8px', borderRadius: 8, width: 'calc(100% - 16px)' }
                        }))}
                    />
                )}
            </div>
            {!isMobile && (
                <div style={{ padding: 10, borderTop: `1px solid ${themeStyles.border}` }}>
                    <Button block type="text" icon={<CloseOutlined />} onClick={() => setIsOpen(false)} style={{ color: themeStyles.subText }}>Close Chat</Button>
                </div>
            )}
        </div>
    );
};

// ============================================================================
// MAIN COMPONENT: PRO CHAT WIDGET
// ============================================================================
const ProChatWidget = ({ onViewDetail }) => {
    const { isDarkMode } = useTheme();
    const navigate = useNavigate();
    const screens = useBreakpoint();
    const isMobile = !screens.md;
    const token = localStorage.getItem('token');
    const user = token ? JSON.parse(localStorage.getItem('user')) : null;
    const isAdmin = user?.role?.toUpperCase() === 'ADMIN' || user?.roles?.includes('Admin');

    const currentTheme = isDarkMode ? APP_THEME.colors.dark : APP_THEME.colors.light;
    const themeStyles = {
        bg: currentTheme.bg,
        sidebarBg: isDarkMode ? '#0f172a' : '#f8fafc',
        headerBg: currentTheme.cardBg,
        border: currentTheme.border,
        text: currentTheme.text,
        subText: currentTheme.subText,
        inputAreaBg: currentTheme.cardBg,
        otherBubbleBg: isDarkMode ? '#334155' : '#f1f5f9',
        otherBubbleText: currentTheme.text,
        brandColor: APP_THEME.colors.primary,
    };

    const [isOpen, setIsOpen] = useState(false);
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [connection, setConnection] = useState(null);
    const [rooms, setRooms] = useState([]);
    const [currentRoomId, setCurrentRoomId] = useState(null);
    const [currentRoomName, setCurrentRoomName] = useState("");
    const [messages, setMessages] = useState([]);
    const [inputText, setInputText] = useState('');
    const [isGroupsLoading, setIsGroupsLoading] = useState(false);

    // Member Management States
    const [isMembersModalVisible, setIsMembersModalVisible] = useState(false);
    const [groupMembers, setGroupMembers] = useState([]);
    const [loadingMembers, setLoadingMembers] = useState(false);

    // AI States
    const [aiMessages, setAiMessages] = useState([]); // Default empty, wait for load history
    const [isAiTyping, setIsAiTyping] = useState(false);
    const [isListening, setIsListening] = useState(false);

    // Logic: Xác định chế độ AI dựa vào tên nhóm
    const isAIChat = currentRoomName === 'AI Assistant';

    const messagesEndRef = useRef(null);
    const [isCreateGroupModalVisible, setIsCreateGroupModalVisible] = useState(false);
    const [newGroupName, setNewGroupName] = useState('');
    const [isAddMemberModalVisible, setIsAddMemberModalVisible] = useState(false);
    const [newMemberId, setNewMemberId] = useState('');

    const suggestions = [
        { label: "👤 Add Employee", isForm: true, formTitle: "Create New Account", formData: { actionPrefix: "Create new employee account:", fields: [{ name: "fullName", label: "Full Name", type: "text", required: true, placeholder: "Ex: John Doe" }, { name: "email", label: "Email", type: "text", required: true, placeholder: "user@example.com" }, { name: "role", label: "Role", type: "select", required: true, options: ["Admin", "User", "Manager"] }] } },
        { label: "📥 Import Stock", isForm: true, formTitle: "Create IMPORT Receipt", formData: { actionPrefix: "Execute stock import (Type='IMPORT'):", fields: [{ name: "productName", label: "Product", type: "api-select", apiEndpoint: "/Lookup/products", required: true, placeholder: "Find product..." }, { name: "quantity", label: "Quantity", type: "number", required: true, placeholder: "0" }, { name: "warehouseId", label: "Import to Warehouse", type: "api-select", apiEndpoint: "/Lookup/warehouses", required: true, placeholder: "Select warehouse..." }, { name: "locationName", label: "Location / Shelf", type: "api-select", apiEndpoint: "/Lookup/locations", required: true, placeholder: "Select shelf...", dependency: "warehouseId" }, { name: "partnerName", label: "Supplier", type: "api-select", apiEndpoint: "/Lookup/partners", required: true, placeholder: "Find supplier..." }, { name: "price", label: "Import Price (Optional)", type: "number", required: false, placeholder: "Leave empty for default" }] } },
        { label: "📤 Export Stock", isForm: true, formTitle: "Create EXPORT Receipt", formData: { actionPrefix: "Execute stock export (Type='EXPORT'):", fields: [{ name: "productName", label: "Product", type: "api-select", apiEndpoint: "/Lookup/products", required: true, placeholder: "Search product name..." }, { name: "warehouseId", label: "Export from Warehouse", type: "api-select", apiEndpoint: "/Lookup/warehouses", required: true, placeholder: "Select warehouse...", dependency: "productName", dependencyLabel: "Product" }, { name: "quantity", label: "Quantity", type: "number", required: true, placeholder: "0" }, { name: "price", label: "Actual Sale Price", type: "number", required: true, placeholder: "Enter sale price..." }, { name: "partnerName", label: "Customer", type: "api-select", apiEndpoint: "/Lookup/partners", required: true, placeholder: "Find buyer..." }] } },
        { label: "📊 IP15PM Stock", cmd: "Check inventory for iPhone 15 Pro Max" },
        { label: "⚠️ Low Stock", cmd: "List products that are running low" },
    ];

    const handleSuggestionClick = (item) => {
        if (!isAdmin) return;
        if (item.isForm) {
            const formMessage = { id: Date.now(), sender: 'bot', type: 'form', text: item.formTitle, data: item.formData };
            setAiMessages(prev => [...prev, formMessage]);
            setTimeout(scrollToBottom, 100);
        } else {
            handleSendAIMessage(item.cmd);
        }
    };

    // --- 1. SETUP SIGNALR CONNECTION ---
    useEffect(() => {
        if (!token) return;
        let hubUrl = "https://localhost:7261/hubs/chat";
        if (axiosClient.defaults.baseURL && axiosClient.defaults.baseURL.startsWith('http')) {
            const rootUrl = axiosClient.defaults.baseURL.replace('/api', '');
            hubUrl = `${rootUrl}/hubs/chat`;
        }
        const newConnection = new HubConnectionBuilder()
            .withUrl(hubUrl, { accessTokenFactory: () => token, skipNegotiation: true, transport: 1 })
            .withAutomaticReconnect()
            .configureLogging(LogLevel.None)
            .build();

        setConnection(newConnection);
        // Lưu ý: Không gọi fetchMyGroups ở đây, đợi connection start xong
    }, [token]);

    // --- 2. HANDLE SIGNALR EVENTS & INITIAL LOAD ---
    useEffect(() => {
        if (!connection) return;

        const startConnection = async () => {
            try {
                if (connection.state === "Disconnected") {
                    await connection.start();
                    console.log("SignalR Connected!");
                }

                // Sau khi kết nối thành công mới tải danh sách nhóm
                // Điều này đảm bảo khi handleJoinRoom được gọi, SignalR đã sẵn sàng
                fetchMyGroups();

                connection.on("ReceiveMessage", (msg) => {
                    // Chỉ thêm tin nhắn nếu nó thuộc về phòng hiện tại
                    if (msg.chatGroupId === currentRoomId) {
                        if (currentRoomName === 'AI Assistant') {
                            setAiMessages(prev => [...prev, msg]);
                        } else {
                            setMessages(prev => [...prev, msg]);
                        }
                        scrollToBottom();
                    }
                });

                connection.on("LoadHistory", (history) => {
                    console.log("Loaded history for room:", currentRoomName, history.length);
                    if (currentRoomName === 'AI Assistant') {
                        setAiMessages(history);
                    } else {
                        setMessages(history);
                    }
                    scrollToBottom();
                });

                connection.on("UpdateGroupList", () => {
                    message.info('Group list updated');
                    fetchMyGroups();
                });

            } catch (err) { console.error("Connection Error: ", err); }
        };

        startConnection();

        return () => {
            connection.off("ReceiveMessage");
            connection.off("LoadHistory");
            connection.off("UpdateGroupList");
        };
    }, [connection, currentRoomId, currentRoomName]); // 🔥 Quan trọng: Chạy lại listener khi đổi phòng

    // --- 3. TRIGGER LOAD HISTORY KHI ĐỔI PHÒNG ---
    // Fix lỗi Reload: Khi Connection vừa chuyển sang "Connected" hoặc ID phòng thay đổi,
    // chúng ta chủ động gọi LoadHistory.
    useEffect(() => {
        if (connection && connection.state === "Connected" && currentRoomId) {
            console.log("Triggering LoadHistory for:", currentRoomId);
            connection.invoke("LoadHistory", currentRoomId).catch(console.error);
            connection.invoke("JoinGroup", currentRoomId).catch(console.error);
        }
    }, [currentRoomId, connection?.state]); // Chạy khi ID thay đổi hoặc trạng thái kết nối thay đổi

    const fetchMyGroups = async () => {
        if (!token) return;
        setIsGroupsLoading(true);
        try {
            const res = await axiosClient.get('/Chat/my-groups');
            let groupList = res.data || [];

            if (isAdmin) {
                try {
                    const aiRes = await axiosClient.get('/Chat/ai-group');
                    if (aiRes.data) {
                        const exists = groupList.some(g => g.id === aiRes.data.id);
                        if (!exists) {
                            groupList = [{ id: aiRes.data.id, name: aiRes.data.name, isSystemDefault: false }, ...groupList];
                        }
                    }
                } catch (e) { console.error("Error fetching AI Group", e); }
            }

            setRooms(groupList);
            // Mặc định vào nhóm đầu tiên
            if (groupList.length > 0 && !currentRoomId) {
                // Chỉ set state ID, việc gọi SignalR để cho useEffect xử lý
                setCurrentRoomId(groupList[0].id);
                setCurrentRoomName(groupList[0].name);
            }
        } catch (error) { console.error(error); }
        finally { setIsGroupsLoading(false); }
    };

    // --- HÀM MỚI: Lấy danh sách thành viên ---
    const fetchGroupMembers = async () => {
        if (!currentRoomId || currentRoomName === 'AI Assistant') return;
        setLoadingMembers(true);
        try {
            const res = await axiosClient.get(`/Chat/groups/${currentRoomId}/members`);
            setGroupMembers(res.data);
            setIsMembersModalVisible(true);
        } catch (error) {
            message.error("Không thể tải danh sách thành viên");
        } finally {
            setLoadingMembers(false);
        }
    };

    // --- HÀM MỚI: Xóa thành viên ---
    const handleRemoveMember = async (targetUserId) => {
        try {
            await axiosClient.delete(`/Chat/groups/${currentRoomId}/members/${targetUserId}`);
            message.success("Đã xóa thành viên");
            // Refresh lại danh sách sau khi xóa
            setGroupMembers(prev => prev.filter(m => m.userId !== targetUserId));

            // Nếu tự xóa chính mình thì reload lại danh sách nhóm và reset chat
            const myId = user?.id || user?.sub;
            const myUsername = user?.username;
            // Kiểm tra lỏng lẻo vì ID có thể là GUID hoặc username tùy logic backend
            if (targetUserId == myId || targetUserId == myUsername) {
                setIsMembersModalVisible(false);
                fetchMyGroups();
                setCurrentRoomId(null);
                setCurrentRoomName("");
            }
        } catch (error) {
            message.error(error.response?.data || "Lỗi khi xóa thành viên");
        }
    };

    const handleJoinRoom = (roomOrId) => {
        let room = typeof roomOrId === 'object' ? roomOrId : rooms.find(r => r.id === roomOrId);
        if (!room) return;

        setCurrentRoomId(room.id);
        setCurrentRoomName(room.name);

        // Reset tạm thời để tránh hiển thị tin nhắn cũ của phòng trước
        if (room.name === 'AI Assistant') setAiMessages([]);
        else setMessages([]);

        setIsSidebarOpen(false);
        // Lưu ý: Không gọi connection.invoke ở đây nữa, useEffect sẽ tự lo
    };

    const handleSendGroupMessage = async () => {
        if (!inputText.trim() || !connection) return;
        try {
            const myName = user?.fullName || user?.username || 'Guest';
            await connection.invoke("SendMessageToGroup", currentRoomId, inputText, myName);
            setInputText('');
        } catch (e) { console.error(e); }
    };

    const handleSendAIMessage = async (text = inputText) => {
        if (!isAdmin) {
            message.error("You do not have permission to use AI Assistant!");
            return;
        }
        if (!text.trim()) return;

        const userMsg = { id: Date.now(), text: text, sender: 'user', type: 'text' };
        setAiMessages(prev => [...prev, userMsg]);
        setInputText("");
        setIsAiTyping(true);
        scrollToBottom();

        try {
            // Safety Net: Tìm lại ID nếu bị thiếu
            let targetGroupId = currentRoomId;
            if (!targetGroupId && isAIChat) {
                const res = await axiosClient.get('/Chat/ai-group');
                targetGroupId = res.data.id;
                setCurrentRoomId(targetGroupId);
            }

            if (!targetGroupId) throw new Error("Missing Group ID");

            const res = await processAICommand(text, targetGroupId);

            const botMsg = {
                id: Date.now() + 1,
                sender: 'bot',
                type: res.type || 'text',
                data: res.data || res.items,
                text: res.message || res.text || "...",
                path: res.path
            };

            setAiMessages(prev => [...prev, botMsg]);
            if (res.type === 'navigate' && res.path) {
                setTimeout(() => { navigate(res.path); message.success(`Redirecting...`); }, 1500);
            }
        } catch (err) {
            console.error(err);
            const errorMsg = { id: Date.now() + 1, text: err.response?.data?.error || err.message || "AI System Busy.", sender: 'bot', type: 'text' };
            setAiMessages(prev => [...prev, errorMsg]);
        } finally {
            setIsAiTyping(false);
            scrollToBottom();
        }
    };

    const handleSendMessage = () => {
        if (isAIChat) {
            handleSendAIMessage();
        } else {
            handleSendGroupMessage();
        }
    };

    const startListening = () => {
        if (!('webkitSpeechRecognition' in window)) { message.warning("Browser not supported"); return; }
        const recognition = new window.webkitSpeechRecognition();
        recognition.lang = 'en-US';
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.onstart = () => setIsListening(true);
        recognition.onend = () => setIsListening(false);
        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            setInputText(transcript);
            if (isAIChat) handleSendAIMessage(transcript);
        };
        recognition.start();
    };

    const scrollToBottom = () => setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    const getAvatarColor = (name) => { if (!name) return themeStyles.brandColor; let hash = 0; for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash); const c = (hash & 0x00FFFFFF).toString(16).toUpperCase(); return '#' + '00000'.substring(6 - c.length) + c; };
    const getInitials = (name) => name ? name.trim().charAt(0).toUpperCase() : <UserOutlined />;

    // ============================================================================
    // RENDER HELPERS
    // ============================================================================
    const renderAIMessageContent = (msg) => {
        let actualMsg = { ...msg };
        if (msg.content && typeof msg.content === 'string') {
            const trimmedContent = msg.content.trim();
            if (trimmedContent.startsWith('{') || trimmedContent.startsWith('[')) {
                try {
                    const parsed = JSON.parse(trimmedContent);
                    actualMsg = { ...actualMsg, ...parsed };
                } catch (e) {
                    actualMsg.text = msg.content;
                    actualMsg.type = 'text';
                }
            } else {
                actualMsg.text = msg.content;
                actualMsg.type = 'text';
            }
        }

        const type = actualMsg.type || 'text';
        const data = actualMsg.data;
        const textDisplay = actualMsg.text || actualMsg.message || actualMsg.content || "";

        if (type === 'form' && data) {
            return (
                <div className="flex flex-col gap-2 min-w-[280px]">
                    <div className="text-sm text-gray-600 mb-1 flex items-center gap-2">
                        <RobotOutlined className="text-purple-500" /> {textDisplay}
                    </div>
                    <AIForm data={data} onSubmit={(cmd) => handleSendAIMessage(cmd)} />
                </div>
            );
        }

        if (type === 'receipt' && data) {
            const isImport = data.title?.toUpperCase().includes('IMPORT') || data.title?.toUpperCase().includes('NHẬP') || data.Type?.includes('IMPORT');
            const colorClass = isImport ? "from-green-500 to-teal-500" : "from-orange-500 to-red-500";
            const icon = isImport ? <ImportOutlined /> : <ExportOutlined />;
            const statusColor = isImport ? "success" : "warning";
            return (
                <div className="flex flex-col gap-2 min-w-[280px] max-w-[320px]">
                    <div className="text-sm text-gray-500 mb-1 flex items-center gap-2"><CheckCircleOutlined className="text-green-500" /> Task Completed</div>
                    <div onClick={() => { const tId = data.transactionId || data.TransactionId; if (tId) onViewDetail && onViewDetail(tId); else message.warning("ID not found!"); }} className="bg-white dark:bg-[#1f1f1f] rounded-xl border border-gray-200 dark:border-gray-700 shadow-md overflow-hidden relative cursor-pointer hover:shadow-xl hover:scale-[1.02] transition-all duration-300 group">
                        <div className={`absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r ${colorClass}`}></div>
                        <div className="p-5">
                            <div className="flex justify-between items-start mb-4 border-b border-dashed border-gray-200 dark:border-gray-700 pb-3">
                                <div>
                                    <div className={`flex items-center gap-2 text-lg font-bold ${isImport ? 'text-green-600' : 'text-orange-600'}`}>{icon} <span>{data.title || 'RECEIPT'}</span></div>
                                    <div className="text-[11px] text-gray-400 mt-1 flex gap-2"><span>{data.TicketCode}</span><span>•</span><span>{new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</span></div>
                                </div>
                                <Tag color={statusColor} className="m-0">SUCCESS</Tag>
                            </div>
                            <div className="space-y-2.5">{data.fields?.map((f, i) => (<div key={i} className="flex justify-between text-xs items-center"><span className="text-gray-500 dark:text-gray-400">{f.label}:</span><span className={`font-medium ${f.label.includes('Total') || f.label.includes('Amount') ? 'text-base font-bold text-blue-600 dark:text-blue-400' : 'text-gray-800 dark:text-gray-200'}`}>{f.value}</span></div>))}</div>
                            {data.footer && (<div className="mt-4 pt-3 border-t border-gray-100 dark:border-gray-700 text-[11px] text-center text-gray-500 italic bg-gray-50 dark:bg-[#2a2a2a] -mx-5 -mb-5 py-2">{data.footer}</div>)}
                            <div className="absolute inset-0 bg-black/5 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none"><span className="bg-white dark:bg-black px-3 py-1 rounded-full text-xs shadow-sm font-medium">View Detail</span></div>
                        </div>
                    </div>
                </div>
            );
        }

        if (type === 'rich_table' && data) {
            let headers = [], rows = [];
            if (data.headers) { headers = data.headers; rows = data.rows || []; }
            else if (Array.isArray(data) && data.length > 0) {
                const firstItem = data[0];
                if (typeof firstItem === 'object') {
                    headers = Object.keys(firstItem);
                    rows = data.map(item => Object.values(item));
                }
            }
            if (headers.length === 0) return <div className="text-red-500 text-xs">Invalid table data</div>;
            const columns = headers.map((h, i) => ({
                title: <span className="text-[10px] uppercase font-bold text-gray-400">{h}</span>, dataIndex: `col_${i}`, key: i,
                render: t => { const valStr = String(t); if (valStr.includes('₫') || valStr.includes('$')) return <span className="font-mono text-blue-600 dark:text-blue-400">{t}</span>; if (!isNaN(t) && Number(t) <= 5) return <Tag color="red" className="mr-0 font-bold">{t}</Tag>; return <span className="text-xs">{t}</span>; }
            }));
            const dataSource = rows.map((row, i) => { const obj = { key: i }; row.forEach((c, idx) => obj[`col_${idx}`] = c); return obj; });
            return (
                <div className="flex flex-col gap-2 w-full max-w-full overflow-hidden">
                    <div className="text-xs text-gray-500 mb-1 flex items-center gap-2">
                        <TableOutlined className="text-blue-500" /> {textDisplay}
                    </div>
                    <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden bg-white dark:bg-[#1f1f1f]">
                        <Table dataSource={dataSource} columns={columns} pagination={{ pageSize: 5, size: 'small', hideOnSinglePage: true }} size="small" scroll={{ x: 'max-content' }} />
                    </div>
                </div>
            );
        }

        if (type === 'rich_stats' && data) {
            const value = data.value ?? data.Stock ?? 0; const title = data.title ?? data.Name ?? 'Inventory'; const subValue = data.subValue ?? `Price: ${data.Price} • ${data.Status}`;
            return (<div className="flex flex-col gap-2 min-w-[240px]"><div className="text-sm text-gray-600 dark:text-gray-300 mb-1 flex items-center gap-2"><BarChartOutlined className="text-blue-500" /> {textDisplay}</div><Card size="small" className="border border-blue-100 shadow-sm bg-gradient-to-br from-blue-50 to-white dark:from-blue-900/20 dark:to-[#1f1f1f] dark:border-blue-900"><Statistic title={<span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{title}</span>} value={value} precision={0} valueStyle={{ color: data.trend === 'up' ? '#10b981' : '#3b82f6', fontWeight: 700, fontSize: 24 }} prefix={data.trend === 'up' ? <ArrowUpOutlined /> : (data.trend === 'down' ? <ArrowDownOutlined /> : null)} suffix={<span className="text-xs font-normal text-gray-400 ml-2">{data.percent ? `(${data.percent})` : ''}</span>} />{data.subValue && <div className="text-xs text-gray-500 dark:text-gray-400 mt-2 pt-2 border-t border-gray-100 dark:border-gray-700">{subValue}</div>}</Card></div>);
        }

        if (type === 'navigate') { return (<div className="flex flex-col gap-2 items-start"><div className="text-sm">{textDisplay}</div><Button type="primary" icon={<LinkOutlined />} size="small" onClick={() => { window.location.href = msg.path; message.success(`Redirecting: ${msg.path}`); }}>Go to page</Button></div>); }

        return (
            <div className="prose prose-sm dark:prose-invert max-w-none text-gray-800 dark:text-gray-200 leading-relaxed">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{textDisplay}</ReactMarkdown>
                <div className="absolute -top-2 -right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Tooltip title="Copy">
                        <Button type="text" size="small" icon={<CopyOutlined />} onClick={() => { navigator.clipboard.writeText(textDisplay); message.success("Copied!"); }} className="text-gray-400 hover:text-blue-500 bg-white/80 dark:bg-black/50 backdrop-blur-sm shadow-sm" />
                    </Tooltip>
                </div>
            </div>
        );
    };

    const renderGroupMessageContent = (content, isSystem) => {
        const idMatch = content.match(/\[ID:([a-zA-Z0-9-]+)\]/); let displayContent = content; let viewId = null; if (idMatch) { viewId = idMatch[1]; displayContent = content.replace(idMatch[0], '').trim(); }
        return (<div style={{ width: '100%' }}>{displayContent.split('\n').map((line, idx) => (<div key={idx} style={{ marginBottom: 4, fontWeight: (line.includes('#') || idx === 0) && isSystem ? 'bold' : 'normal', color: isSystem ? (isDarkMode ? '#e2e8f0' : '#1e293b') : 'inherit', fontSize: isSystem && idx === 0 ? 15 : 14 }}>{line}</div>))}{viewId && (<div style={{ marginTop: 10, paddingTop: 10, borderTop: isSystem ? '1px dashed rgba(0,0,0,0.1)' : 'none' }}><Button type="primary" size="small" block icon={<FileTextOutlined />} onClick={() => onViewDetail && onViewDetail(viewId)} style={{ borderRadius: 6, background: '#3b82f6', borderColor: '#3b82f6' }}>View Details</Button></div>)}</div>);
    };

    if (!token) return null;
    if (!isOpen) return (<div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 9999 }}><Badge count={0} dot><Button type="primary" shape="circle" size="large" icon={isAIChat ? <RobotOutlined /> : <TeamOutlined />} style={{ width: 56, height: 56, background: isAIChat ? 'linear-gradient(135deg, #6366f1, #a855f7)' : themeStyles.brandColor, border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.2)' }} onClick={() => setIsOpen(true)} /></Badge></div>);

    const activeMessages = isAIChat ? aiMessages : messages;

    return (
        <div style={{ position: 'fixed', bottom: isMobile ? 0 : 24, right: isMobile ? 0 : 24, zIndex: 9999, width: isMobile ? '100vw' : 700, height: isMobile ? '100vh' : 600, borderRadius: isMobile ? 0 : 16, display: 'flex', overflow: 'hidden', border: isMobile ? 'none' : `1px solid ${themeStyles.border}`, background: themeStyles.bg, boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)', transition: 'all 0.3s ease' }}>
            {!isMobile && (
                <div style={{ width: 240, flexShrink: 0 }}>
                    <SidebarContent themeStyles={themeStyles} currentRoomId={currentRoomId} handleChangeRoom={handleJoinRoom} rooms={rooms} isMobile={isMobile} setIsOpen={setIsOpen} isLoading={isGroupsLoading} onOpenCreateGroup={() => setIsCreateGroupModalVisible(true)} user={user} />
                </div>
            )}
            <Drawer title="Chat Groups" placement="left" onClose={() => setIsSidebarOpen(false)} open={isSidebarOpen} width={280} zIndex={10000} styles={{ body: { padding: 0 } }} headerStyle={{ background: themeStyles.headerBg, color: themeStyles.text }} drawerStyle={{ background: themeStyles.bg }}>
                <SidebarContent themeStyles={themeStyles} currentRoomId={currentRoomId} handleChangeRoom={handleJoinRoom} rooms={rooms} isMobile={isMobile} setIsOpen={setIsOpen} isLoading={isGroupsLoading} onOpenCreateGroup={() => setIsCreateGroupModalVisible(true)} user={user} />
            </Drawer>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: themeStyles.bg, minWidth: 0 }}>
                {/* HEADER */}
                <div style={{ padding: '12px 16px', borderBottom: `1px solid ${themeStyles.border}`, background: themeStyles.headerBg, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, overflow: 'hidden' }}>
                        {isMobile && <Button type="text" icon={<MenuOutlined />} onClick={() => setIsSidebarOpen(true)} style={{ color: themeStyles.text }} />}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                                <Text strong style={{ color: themeStyles.text, fontSize: 15 }} ellipsis>{currentRoomName || "Select group..."}</Text>
                                <span style={{ fontSize: 11, color: isAIChat ? '#a855f7' : (connection?.state === "Connected" ? APP_THEME.colors.success : themeStyles.subText) }}>{isAIChat ? 'AI Assistant Online' : (connection?.state === "Connected" ? 'Online' : 'Connecting...')}</span>
                            </div>
                        </div>
                    </div>
                    <div style={{ display: 'flex', gap: 4 }}>
                        {!isAIChat && currentRoomId && isAdmin && (<Tooltip title="Add Member"><Button type="text" icon={<UserAddOutlined />} onClick={() => setIsAddMemberModalVisible(true)} style={{ color: themeStyles.text }} /></Tooltip>)}
                        
                        {/* --- NÚT INFO ĐỂ MỞ MODAL THÀNH VIÊN --- */}
                        {!isAIChat && currentRoomId && (
                            <Tooltip title="Members Info">
                                <Button type="text" icon={<InfoCircleOutlined />} onClick={fetchGroupMembers} style={{ color: themeStyles.text }} />
                            </Tooltip>
                        )}
                        
                        <Button type="text" icon={<MinusOutlined />} onClick={() => setIsOpen(false)} style={{ color: themeStyles.text }} />
                    </div>
                </div>
                {/* MESSAGES LIST */}
                <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px' }}>
                    {activeMessages.length === 0 && (
                        <div style={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', color: themeStyles.subText, opacity: 0.6 }}>
                            {isAIChat ? <RobotOutlined style={{ fontSize: 48, marginBottom: 16 }} /> : <TeamOutlined style={{ fontSize: 48, marginBottom: 16 }} />}
                            <p>Start a conversation...</p>
                        </div>
                    )}
                    {activeMessages.map((msg, i) => {
                        const isMe = user && (msg.senderName === user.fullName || msg.senderName === user.username) || (msg.sender === 'user');
                        const isSystem = msg.senderRole === 'System';
                        const isBot = msg.sender === 'bot';
                        return (
                            <div key={i} style={{ display: 'flex', flexDirection: isMe ? 'row-reverse' : 'row', marginBottom: 16, gap: 12 }}>
                                {!isMe && (<Avatar size={32} icon={isBot ? <RobotOutlined /> : <UserOutlined />} style={{ backgroundColor: isBot ? '#8b5cf6' : getAvatarColor(msg.senderName), border: `2px solid ${themeStyles.bg}`, boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>{!isBot && getInitials(msg.senderName)}</Avatar>)}
                                <div style={{ maxWidth: '85%', display: 'flex', flexDirection: 'column', alignItems: isMe ? 'flex-end' : 'flex-start' }}>
                                    {!isMe && !isBot && <span style={{ fontSize: 11, color: themeStyles.subText, marginLeft: 4, marginBottom: 4 }}>{msg.senderName}</span>}
                                    <div style={{ padding: isSystem ? '12px' : '10px 16px', borderRadius: 18, background: isBot ? (isDarkMode ? '#2e1065' : '#f3e8ff') : (isSystem ? (isDarkMode ? '#1e293b' : '#eff6ff') : (isMe ? (isAIChat ? 'linear-gradient(135deg, #6366f1, #a855f7)' : themeStyles.brandColor) : themeStyles.otherBubbleBg)), border: isSystem ? `1px solid ${isDarkMode ? '#334155' : '#bfdbfe'}` : 'none', color: (isMe || isBot && isDarkMode) ? '#fff' : (isBot ? '#4c1d95' : themeStyles.otherBubbleText), boxShadow: '0 2px 5px rgba(0,0,0,0.05)', borderBottomRightRadius: isMe ? 4 : 18, borderBottomLeftRadius: isMe ? 18 : 4, fontSize: 14, lineHeight: 1.5, minWidth: isSystem ? 250 : 'auto', maxWidth: '100%' }}>
                                        {isAIChat ? renderAIMessageContent(msg) : renderGroupMessageContent(msg.content, isSystem)}
                                    </div>
                                    <span style={{ fontSize: 10, color: themeStyles.subText, marginTop: 4, opacity: 0.8, marginInline: 4 }}>{new Date(msg.timestamp || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                </div>
                            </div>
                        );
                    })}
                    {isAIChat && isAiTyping && (<div style={{ display: 'flex', gap: 12, marginBottom: 16 }}><Avatar size={32} icon={<RobotOutlined />} style={{ backgroundColor: '#8b5cf6' }} /><div style={{ padding: '12px', borderRadius: 18, background: isDarkMode ? '#2e1065' : '#f3e8ff', borderBottomLeftRadius: 4 }}><Spin size="small" /></div></div>)}
                    <div ref={messagesEndRef} />
                </div>
                {isAIChat && isAdmin && (
                    <div style={{ padding: '8px 16px', display: 'flex', gap: 8, overflowX: 'auto', background: themeStyles.bg, borderTop: `1px solid ${themeStyles.border}` }}>
                        {suggestions.map((s, idx) => (<Tag key={idx} color="purple" style={{ cursor: 'pointer', borderRadius: 12, padding: '4px 10px', display: 'flex', alignItems: 'center', gap: 4 }} onClick={() => handleSuggestionClick(s)}>{s.isForm && <FileTextOutlined />} {s.label}</Tag>))}
                    </div>
                )}
                <div style={{ padding: 16, borderTop: `1px solid ${themeStyles.border}`, background: themeStyles.inputAreaBg, display: 'flex', gap: 10, alignItems: 'center' }}>
                    {isAIChat && isAdmin && (<Tooltip title={isListening ? "Listening..." : "Input by voice"}><Button shape="circle" className={isListening ? "animate-pulse" : ""} icon={isListening ? <AudioMutedOutlined style={{ color: 'red' }} /> : <AudioOutlined />} onClick={startListening} style={{ borderColor: isListening ? 'red' : undefined }} /></Tooltip>)}
                    <Input value={inputText} onChange={e => setInputText(e.target.value)} onPressEnter={handleSendMessage} placeholder={isAIChat ? "Ask AI about inventory..." : "Enter message..."} style={{ borderRadius: 24, background: isDarkMode ? '#1e293b' : '#f1f5f9', border: 'none', padding: '8px 16px' }} disabled={!currentRoomId || (connection?.state !== "Connected" && !isAIChat)} />
                    <Button type="primary" shape="circle" size="large" icon={<SendOutlined />} onClick={handleSendMessage} disabled={!currentRoomId || (connection?.state !== "Connected" && !isAIChat)} style={{ boxShadow: '0 4px 6px rgba(99, 102, 241, 0.3)', background: isAIChat ? 'linear-gradient(135deg, #6366f1, #a855f7)' : themeStyles.brandColor, border: 'none' }} />
                </div>
            </div>
            
            {/* --- MODAL TẠO NHÓM (Z-INDEX 10005) --- */}
            <Modal title="Create Group" open={isCreateGroupModalVisible} zIndex={10005} onOk={() => {
                if (!newGroupName.trim()) return message.error('Name required'); axiosClient.post('/Chat/groups', { name: newGroupName, isDefault: false }).then(res => {
                    message.success('Created');
                    setIsCreateGroupModalVisible(false);
                    setNewGroupName('');
                    fetchMyGroups();
                    handleJoinRoom(res.data);
                }).catch(err => message.error('Error'));
            }} onCancel={() => setIsCreateGroupModalVisible(false)}><Input placeholder="Group Name" value={newGroupName} onChange={e => setNewGroupName(e.target.value)} prefix={<TeamOutlined />} /></Modal>
            
            {/* --- MODAL THÊM THÀNH VIÊN (Z-INDEX 10005) --- */}
            <Modal title="Add Member" open={isAddMemberModalVisible} zIndex={10005} onOk={() => { if (!newMemberId.trim()) return message.error('User required'); axiosClient.post(`/Chat/groups/${currentRoomId}/members`, { userId: newMemberId }).then(() => { message.success('Added'); setIsAddMemberModalVisible(false); setNewMemberId(''); }).catch(err => message.error('Error')); }} onCancel={() => setIsAddMemberModalVisible(false)}><Input placeholder="User Email/ID" value={newMemberId} onChange={e => setNewMemberId(e.target.value)} prefix={<UserAddOutlined />} /></Modal>
            
            {/* --- MODAL QUẢN LÝ THÀNH VIÊN (Z-INDEX 10005) --- */}
            <Modal
                title={`Members of ${currentRoomName}`}
                open={isMembersModalVisible}
                onCancel={() => setIsMembersModalVisible(false)}
                footer={null}
                zIndex={10005} 
            >
                {loadingMembers ? <Spin style={{ display: 'block', margin: '20px auto' }} /> : (
                    <List
                        dataSource={groupMembers}
                        renderItem={member => {
                            const myId = user?.id || user?.sub;
                            const myUsername = user?.username;
                            const isMe = member.userId == myId || member.userId == myUsername;
                            return (
                                <List.Item
                                    actions={[
                                        // Chỉ hiện nút xóa nếu là Admin hoặc tự xóa chính mình
                                        (isAdmin || isMe) && (
                                            <Popconfirm
                                                title={isMe ? "Leave group?" : "Remove this user?"}
                                                onConfirm={() => handleRemoveMember(member.userId)}
                                                okText="Yes"
                                                cancelText="No"
                                            >
                                                <Button type="text" danger icon={<DeleteOutlined />} />
                                            </Popconfirm>
                                        )
                                    ]}
                                >
                                    <List.Item.Meta
                                        avatar={<Avatar style={{ backgroundColor: getAvatarColor(member.userName) }}>{getInitials(member.userName)}</Avatar>}
                                        title={<span>{member.userName} {isMe && "(You)"}</span>}
                                        description={<Tag color={member.role === 'ADMIN' || member.role === 'OWNER' ? 'blue' : 'default'}>{member.role}</Tag>}
                                    />
                                </List.Item>
                            );
                        }}
                    />
                )}
            </Modal>
        </div>
    );
};

export default ProChatWidget;