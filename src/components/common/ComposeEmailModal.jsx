/* eslint-disable no-empty */
/* eslint-disable no-unused-vars */
/* eslint-disable react-hooks/exhaustive-deps */
import { useState, useEffect } from 'react';
import { Modal, Form, Input, Select, Button, Upload, message, Avatar, Tag, Divider, Space, Tooltip, Grid } from 'antd';
import { MailOutlined, SendOutlined, PaperClipOutlined, UserOutlined, ShopOutlined, CopyOutlined, FilePdfOutlined, SettingOutlined } from '@ant-design/icons';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';

import axiosClient from '../../services/axiosClient'; 
import { getUsers } from '../../services/userService';
import { getPartners } from '../../services/partnerService';

const { useBreakpoint } = Grid; // 👇 1. Import Hook responsive

const ComposeEmailModal = ({ 
    open, 
    onClose, 
    initialEmail = '', 
    transactionData = null 
}) => {
    const [form] = Form.useForm();
    const [loading, setLoading] = useState(false);
    
    // 👇 2. Sử dụng hook để check màn hình
    const screens = useBreakpoint(); 

    // Data States
    const [recipients, setRecipients] = useState([]);
    const [fileList, setFileList] = useState([]);
    const [templates, setTemplates] = useState([]); 
    const [transactions, setTransactions] = useState([]); 
    
    // Logic States
    const [showCcBcc, setShowCcBcc] = useState(false);
    const [selectedContext, setSelectedContext] = useState(null); 
    const [currentTemplateId, setCurrentTemplateId] = useState(null); 

    useEffect(() => {
        if (open) {
            fetchRecipients();
            fetchTemplates();
            if (transactionData) {
                handleContextChange(transactionData);
            } else {
                fetchTransactions();
            }
            if (initialEmail) form.setFieldsValue({ toEmails: [initialEmail] });
        } else {
            resetModal();
        }
    }, [open, initialEmail, transactionData]);

    const resetModal = () => {
        form.resetFields();
        setFileList([]);
        setShowCcBcc(false);
        setSelectedContext(null);
        setCurrentTemplateId(null);
    };

    // --- API CALLS ---
    const fetchTemplates = async () => {
        try {
            const res = await axiosClient.get('/EmailTemplate');
            setTemplates(res.data);
        } catch (error) { console.error("Error loading templates:", error); }
    };

    const fetchTransactions = async () => {
        try {
            const res = await axiosClient.get('/Transactions'); 
            setTransactions(res.data || []); 
        } catch (error) { console.error("Error loading transactions:", error); }
    };

    const fetchRecipients = async () => {
        try {
            const [usersData, partnersData] = await Promise.all([getUsers(), getPartners()]);
            const staffOptions = usersData.map(u => ({
                label: u.fullName, value: u.email, type: 'internal'
            })).filter(u => u.value);
            const partnerOptions = partnersData.map(p => ({
                label: p.name, value: p.email, type: 'partner'
            })).filter(p => p.value);
            setRecipients([...staffOptions, ...partnerOptions]);
        } catch (error) { console.error("Error loading recipients:", error); }
    };

    // --- LOGIC: SELECT CONTEXT ---
    const handleContextChange = async (dataOrId) => {
        let data = dataOrId;
        if (typeof dataOrId === 'string' || typeof dataOrId === 'number') {
            data = transactions.find(t => t.id === dataOrId || t.code === dataOrId || t.Code === dataOrId);
        }
        if (!data) return;

        setSelectedContext(data);
        const displayCode = data.code || data.Code || '...';
        message.info(`Attached transaction data: ${displayCode}`);

        if (!form.getFieldValue('subject')) {
            form.setFieldsValue({ subject: `Information for order #${displayCode}` });
        }

        if (currentTemplateId) {
            applyTemplate(currentTemplateId, data);
        }

        if (data.fileUrl || data.FileUrl) {
            try {
                const url = data.fileUrl || data.FileUrl;
                const response = await fetch(url);
                const blob = await response.blob();
                const file = new File([blob], `Invoice_${displayCode}.pdf`, { type: 'application/pdf' });
                file.uid = '-1'; 
                setFileList(prev => [...prev.filter(f => f.uid !== '-1'), file]); 
            } catch (err) { console.error("Error loading auto-file:", err); }
        }
    };

    // --- LOGIC: APPLY TEMPLATE ---
    const applyTemplate = (templateId, contextData) => {
        const template = templates.find(t => t.id === templateId);
        if (!template) return;

        let { subject, body } = template;
        const data = contextData || {}; 
        const code = data.code || data.Code || '{{MaDon}}'; 
        const customer = data.customerName || data.CustomerName || data.partnerName || data.PartnerName || '{{TenKhach}}';

        subject = subject.replace(/{{MaDon}}/g, code).replace(/{{TenKhach}}/g, customer);
        body = body.replace(/{{MaDon}}/g, code).replace(/{{TenKhach}}/g, customer);

        form.setFieldsValue({ subject, body });
    };

    const onTemplateSelect = (id) => {
        setCurrentTemplateId(id);
        applyTemplate(id, selectedContext);
    };

    // --- SEND EMAIL ---
    const handleSend = async (values) => {
        setLoading(true);
        try {
            const formData = new FormData();
            values.toEmails.forEach(e => formData.append('ToEmails', e));
            if (values.ccEmails) values.ccEmails.forEach(e => formData.append('CcEmails', e));
            if (values.bccEmails) values.bccEmails.forEach(e => formData.append('BccEmails', e));
            
            formData.append('Subject', values.subject);
            formData.append('Body', values.body);

            fileList.forEach(file => {
                const f = file.originFileObj || file;
                formData.append('Attachments', f);
            });

            await axiosClient.post('/Email/send', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            message.success('🚀 Email sent successfully!');
            onClose();
        } catch (error) {
            message.error('Send failed: ' + (error.response?.data?.message || 'System error'));
        } finally {
            setLoading(false);
        }
    };

    const customTagRender = (props) => {
        const { label, value, closable, onClose } = props;
        const isInternal = recipients.find(r => r.value === value)?.type === 'internal';
        return (
            <Tag color={isInternal ? 'blue' : 'green'} closable={closable} onClose={onClose} style={{ marginRight: 3 }}>
                {isInternal ? <UserOutlined /> : <ShopOutlined />} {label}
            </Tag>
        );
    };

    const quillModules = {
        toolbar: [
            [{ 'header': [1, 2, false] }],
            ['bold', 'italic', 'underline', 'strike'],
            [{ 'list': 'ordered' }, { 'list': 'bullet' }],
            [{ 'color': [] }, { 'background': [] }],
            ['link', 'clean']
        ],
    };

    return (
        <Modal
            title={<div className="flex items-center gap-2 text-blue-600 font-bold text-lg"><MailOutlined /> <span>Compose New Email</span></div>}
            open={open}
            onCancel={onClose}
            footer={null}
            // 👇 3. Responsive Modal Width & Position
            width={screens.md ? 900 : '100%'}
            style={{ 
                top: screens.xs ? 0 : 20, 
                margin: screens.xs ? 0 : undefined,
                maxWidth: '100vw'
            }}
            styles={{ body: { padding: screens.xs ? '12px' : '24px' } }} // AntD v5 prop
            centered={!screens.xs}
            maskClosable={false}
        >
            <Form form={form} layout="vertical" onFinish={handleSend} className="mt-2">
                
                {/* --- RESPONSIVE CONTEXT SELECTION --- */}
                {/* Trên mobile (xs) sẽ là flex-col, desktop (md) là flex-row */}
                <div className={`bg-blue-50 p-3 rounded-lg mb-4 border border-blue-100 flex ${screens.md ? 'flex-row' : 'flex-col'} gap-4`}>
                    <div className="flex-1">
                        <span className="text-xs font-bold text-blue-600 uppercase mb-1 block">1. Attach Order (Context)</span>
                        <Select
                            placeholder="🔍 Find order..."
                            showSearch
                            optionFilterProp="children"
                            onChange={handleContextChange}
                            value={selectedContext?.id}
                            style={{ width: '100%' }}
                            disabled={!!transactionData}
                            filterOption={(input, option) => (option?.label ?? '').toLowerCase().includes(input.toLowerCase())}
                        >
                            {transactions.map(t => {
                                const code = t.code || t.Code || 'N/A';
                                const name = t.customerName || t.CustomerName || t.partnerName || t.PartnerName || 'Retail Customer';
                                return (
                                    <Select.Option key={t.id} value={t.id} label={`${code} - ${name}`}>
                                        <div className="flex justify-between w-full">
                                            <span><b className={t.type === 'IMPORT' ? 'text-green-600' : 'text-red-600'}>{code}</b> - {name}</span>
                                        </div>
                                    </Select.Option>
                                );
                            })}
                        </Select>
                    </div>
                    
                    <div className="flex-1">
                        <span className="text-xs font-bold text-green-600 uppercase mb-1 block">2. Select Email Template</span>
                        <div className="flex gap-2">
                            <Select
                                placeholder="📄 Select template..."
                                onChange={onTemplateSelect}
                                allowClear
                                style={{ width: '100%' }}
                            >
                                {templates.map(t => (
                                    <Select.Option key={t.id} value={t.id}>{t.name}</Select.Option>
                                ))}
                            </Select>
                            <Tooltip title="Manage Templates">
                                <Button icon={<SettingOutlined />} href="/email-templates" target="_blank" />
                            </Tooltip>
                        </div>
                    </div>
                </div>

                {/* --- RECIPIENTS --- */}
                <div className="flex flex-col gap-2 mb-2">
                    <div className="flex justify-between items-center">
                        <span className="font-semibold text-gray-700 after:content-['*'] after:text-red-500 after:ml-1">Recipients:</span>
                        <a className="text-xs text-blue-600 cursor-pointer select-none hover:underline" onClick={() => setShowCcBcc(!showCcBcc)}>
                            {showCcBcc ? 'Hide CC/BCC' : 'Show CC/BCC'}
                        </a>
                    </div>
                    <Form.Item name="toEmails" rules={[{ required: true, message: 'Select at least 1 recipient' }]} className="mb-0">
                        <Select 
                            mode="multiple" 
                            placeholder="Select recipient emails..." 
                            options={recipients} 
                            tagRender={customTagRender}
                            size="large"
                        />
                    </Form.Item>
                </div>

                {/* --- RESPONSIVE CC/BCC --- */}
                {/* Trên mobile sẽ là 1 cột, desktop là 2 cột */}
                {showCcBcc && (
                    <div className={`bg-gray-50 p-3 rounded mb-4 grid ${screens.md ? 'grid-cols-2' : 'grid-cols-1'} gap-4 border border-dashed border-gray-300 animate-fadeIn mt-2`}>
                        <div>
                            <span className="block text-sm font-medium text-gray-600 mb-1">CC:</span>
                            <Form.Item name="ccEmails" className="mb-0">
                                <Select mode="multiple" placeholder="CC..." options={recipients} tagRender={customTagRender} />
                            </Form.Item>
                        </div>
                        <div>
                            <span className="block text-sm font-medium text-gray-600 mb-1">BCC:</span>
                            <Form.Item name="bccEmails" className="mb-0">
                                <Select mode="multiple" placeholder="BCC..." options={recipients} tagRender={customTagRender} />
                            </Form.Item>
                        </div>
                    </div>
                )}

                <Form.Item name="subject" rules={[{ required: true, message: 'Please enter subject' }]} className="mt-4">
                    <Input prefix={<span className="font-semibold text-gray-500 mr-2">Subject:</span>} placeholder="Email subject..." size="large" />
                </Form.Item>

                <Form.Item name="body" rules={[{ required: true, message: 'Content cannot be empty' }]}>
                    {/* Điều chỉnh chiều cao editor trên mobile nhỏ hơn một chút */}
                    <ReactQuill 
                        theme="snow" 
                        modules={quillModules} 
                        placeholder="Email content..." 
                        style={{ height: screens.xs ? 200 : 250, marginBottom: screens.xs ? 60 : 50 }} 
                    />
                </Form.Item>

                <Divider style={{ margin: '12px 0' }} />

                {/* --- RESPONSIVE FOOTER ACTION --- */}
                {/* Mobile: Xếp dọc (Upload trước, Send sau). Desktop: Xếp ngang */}
                <div className={`flex ${screens.xs ? 'flex-col gap-4' : 'justify-between items-end'}`}>
                    <div className={screens.xs ? 'w-full' : 'flex-1'}>
                        <Form.Item noStyle>
                            <Upload
                                onRemove={(file) => setFileList(fileList.filter(f => f !== file))}
                                beforeUpload={(file) => { setFileList([...fileList, file]); return false; }}
                                fileList={fileList}
                                multiple
                            >
                                <Button icon={<PaperClipOutlined />} block={screens.xs}>Attach Files</Button>
                            </Upload>
                        </Form.Item>
                        
                        {selectedContext && (
                            <div className="mt-2 text-xs text-green-600 flex items-center gap-1 animate-pulse">
                                <FilePdfOutlined /> 
                                <span>Using data from: <b>{selectedContext.code || selectedContext.Code}</b></span>
                            </div>
                        )}
                    </div>

                    <Space className={screens.xs ? 'w-full flex-col-reverse' : ''} style={{ width: screens.xs ? '100%' : 'auto' }}>
                        <Button size="large" onClick={onClose} block={screens.xs}>Cancel</Button>
                        <Button type="primary" htmlType="submit" loading={loading} icon={<SendOutlined />} size="large" block={screens.xs}>Send Now</Button>
                    </Space>
                </div>
            </Form>
        </Modal>
    );
};

export default ComposeEmailModal;