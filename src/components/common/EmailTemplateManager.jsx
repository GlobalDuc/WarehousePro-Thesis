/* eslint-disable no-unused-vars */
import React, { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Input, message, Popconfirm, Card, Tag, Typography, Space, Grid } from 'antd';
import { PlusOutlined, DeleteOutlined, InfoCircleOutlined, EditOutlined } from '@ant-design/icons';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';
import axiosClient from '../../services/axiosClient'; 

const { Title, Text } = Typography;
const { useBreakpoint } = Grid; // 👇 1. Import Hook để check màn hình

const EmailTemplateManager = () => {
    const [templates, setTemplates] = useState([]);
    const [loading, setLoading] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingTemplate, setEditingTemplate] = useState(null);
    const [form] = Form.useForm();
    
    // 👇 2. Lấy thông tin màn hình
    const screens = useBreakpoint(); 

    useEffect(() => {
        fetchTemplates();
    }, []);

    const fetchTemplates = async () => {
        setLoading(true);
        try {
            const res = await axiosClient.get('/EmailTemplate');
            setTemplates(res.data);
        } catch (error) {
            console.error(error);
            message.error("Error loading template list");
        } finally {
            setLoading(false);
        }
    };

    const openModal = (record = null) => {
        setEditingTemplate(record);
        if (record) {
            form.setFieldsValue({
                name: record.name,
                subject: record.subject,
                body: record.body
            });
        } else {
            form.resetFields();
        }
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingTemplate(null);
        form.resetFields();
    };

    const handleSave = async (values) => {
        try {
            if (editingTemplate) {
                await axiosClient.put(`/EmailTemplate/${editingTemplate.id}`, { 
                    ...values, 
                    id: editingTemplate.id,
                    createdAt: editingTemplate.createdAt 
                });
                message.success("Template updated successfully!");
            } else {
                await axiosClient.post('/EmailTemplate', values);
                message.success("Template created successfully!");
            }
            closeModal();
            fetchTemplates();
        } catch (error) {
            console.error(error);
            message.error("Error saving template");
        }
    };

    const handleDelete = async (id) => {
        try {
            await axiosClient.delete(`/EmailTemplate/${id}`);
            message.success("Template deleted");
            fetchTemplates();
        } catch (error) {
            console.error(error);
            message.error("Delete failed");
        }
    };

    const columns = [
        { 
            title: 'Template Name', 
            dataIndex: 'name', 
            key: 'name', 
            render: text => <b>{text}</b>,
            width: 200, // Thêm width cố định để tính toán scroll tốt hơn
        },
        { 
            title: 'Email Subject', 
            dataIndex: 'subject', 
            key: 'subject',
            width: 250,
            ellipsis: true // Cắt bớt nếu quá dài
        },
        { 
            title: 'Created Date', 
            dataIndex: 'createdAt', 
            key: 'createdAt',
            width: 150,
            render: date => new Date(date).toLocaleDateString('en-US')
        },
        {
            title: 'Action',
            key: 'action',
            width: 180,
            fixed: screens.xs ? false : 'right', // Ghim cột Action bên phải nếu không phải mobile
            render: (_, record) => (
                <Space>
                    <Button 
                        type="default" 
                        icon={<EditOutlined />} 
                        size="small" 
                        onClick={() => openModal(record)}
                    >
                        Edit
                    </Button>

                    <Popconfirm title="Delete this template?" onConfirm={() => handleDelete(record.id)}>
                        <Button danger icon={<DeleteOutlined />} size="small">Delete</Button>
                    </Popconfirm>
                </Space>
            )
        }
    ];

    return (
        // 👇 3. Responsive Padding: Mobile 10px, PC 24px
        <div style={{ padding: screens.md ? 24 : 10 }}>
            <Card>
                {/* 👇 4. Header Responsive: Flex-wrap để rớt dòng trên mobile */}
                <div style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center', 
                    marginBottom: 16,
                    flexWrap: 'wrap', 
                    gap: 10 
                }}>
                    <Title level={4} style={{ margin: 0 }}>Email Templates</Title>
                    <Button type="primary" icon={<PlusOutlined />} onClick={() => openModal(null)}>
                        Create New
                    </Button>
                </div>
                
                <div className="mb-4 bg-blue-50 p-3 rounded border border-blue-200">
                    <InfoCircleOutlined className="text-blue-500 mr-2" />
                    {/* Ẩn bớt text hướng dẫn dài dòng trên mobile */}
                    <Text type="secondary" style={{ fontSize: screens.xs ? 12 : 14 }}>
                        Variables: 
                        <Tag className="ml-2" color="blue">{'{{OrderCode}}'}</Tag>
                        <Tag color="purple">{'{{CustomerName}}'}</Tag>
                    </Text>
                </div>

                <Table 
                    dataSource={templates} 
                    columns={columns} 
                    rowKey="id" 
                    loading={loading} 
                    pagination={{ pageSize: 5 }}
                    // 👇 5. Quan trọng: Scroll ngang trên mobile
                    scroll={{ x: 800 }} 
                />
            </Card>

            <Modal
                title={editingTemplate ? "Edit Template" : "New Template"}
                open={isModalOpen}
                onCancel={closeModal}
                onOk={() => form.submit()}
                // 👇 6. Responsive Modal Width
                width={screens.md ? 800 : '100%'}
                style={{ top: screens.xs ? 10 : 100 }} // Đẩy modal lên cao hơn ở mobile
                destroyOnClose
                bodyStyle={{ padding: screens.xs ? '10px' : '24px' }}
            >
                <Form form={form} layout="vertical" onFinish={handleSave}>
                    <Form.Item name="name" label="Template Name" rules={[{ required: true, message: 'Required' }]}>
                        <Input placeholder="Template Name..." />
                    </Form.Item>
                    
                    <Form.Item name="subject" label="Subject" rules={[{ required: true, message: 'Required' }]}>
                        <Input placeholder="Email Subject..." />
                    </Form.Item>

                    <Form.Item name="body" label="Body" rules={[{ required: true, message: 'Required' }]}>
                        {/* ReactQuill responsive width */}
                        <ReactQuill 
                            theme="snow" 
                            style={{ 
                                height: screens.xs ? 250 : 300, 
                                marginBottom: screens.xs ? 60 : 50 
                            }} 
                        />
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
};

export default EmailTemplateManager;