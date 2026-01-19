import { useEffect, useState } from 'react';
import { Modal, Form, Input, InputNumber, Select, Button, Row, Col, Upload, message, Typography } from 'antd';
import { 
    PlusOutlined, LoadingOutlined, 
    BarcodeOutlined, SkinOutlined, 
    AppstoreOutlined, 
    NumberOutlined, AlertOutlined 
} from '@ant-design/icons';
import { uploadProductImage } from '../../services/productService';
import { useTranslation } from 'react-i18next'; // 👈 IMPORT

const { Option } = Select;
const { Text } = Typography;

const ProductModal = ({ open, onClose, onSubmit, initialValues }) => {
    const { t } = useTranslation(); // 👈 Init Hook
    const [form] = Form.useForm();
    const isEdit = !!initialValues;
    
    // State
    const [loadingImage, setLoadingImage] = useState(false);
    const [imageUrl, setImageUrl] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (open) {
            form.resetFields();
            if (initialValues) {
                form.setFieldsValue(initialValues);
                setImageUrl(initialValues.imageUrl);
            } else {
                form.setFieldsValue({ unit: 'PCS', minStockLevel: 5, stockQuantity: 0 });
                setImageUrl(null);
            }
        }
    }, [open, initialValues, form]);

    const handleOk = async () => {
        try {
            const values = await form.validateFields();
            setSubmitting(true);
            await onSubmit({ ...values, imageUrl });
        } catch (info) {
            console.log('Validate Failed:', info);
        } finally {
            setSubmitting(false);
        }
    };

    // Hàm upload custom
    const customUpload = async ({ file, onSuccess, onError }) => {
        try {
            setLoadingImage(true);
            const url = await uploadProductImage(file);
            setImageUrl(url);
            onSuccess("Ok");
            message.success(t('product.msg.upload_success'));
        } catch (err) {
            onError(err);
            message.error(t('product.msg.upload_error'));
        } finally {
            setLoadingImage(false);
        }
    };

    const uploadButton = (
        <div className="dark:text-gray-300">
            {loadingImage ? <LoadingOutlined /> : <PlusOutlined />}
            <div style={{ marginTop: 8 }}>{t('product.label.upload_btn')}</div>
        </div>
    );

    return (
        <Modal
            title={
                <div className="text-lg font-bold dark:text-white">
                    {isEdit ? `✏️ ${t('product.modal.edit_title')}` : `➕ ${t('product.modal.create_title')}`}
                </div>
            }
            open={open}
            onCancel={onClose}
            width={700}
            centered
            footer={[
                <Button key="back" onClick={onClose} disabled={submitting}>
                    {t('product.modal.cancel')}
                </Button>,
                <Button 
                    key="submit" 
                    type="primary" 
                    loading={submitting} 
                    onClick={handleOk}
                >
                    {isEdit ? t('product.modal.btn_save') : t('product.modal.btn_create')}
                </Button>,
            ]}
        >
            <Form form={form} layout="vertical" className="mt-4">
                <Row gutter={24}>
                    {/* Cột Trái: Thông tin chính */}
                    <Col span={16}>
                        <Form.Item 
                            label={t('product.label.name')} 
                            name="name" 
                            rules={[{ required: true, message: t('product.msg.req_name') }]}
                        >
                            <Input 
                                placeholder={t('product.placeholder.name')} 
                                prefix={<SkinOutlined className="text-gray-400" />} 
                                size="large" 
                            />
                        </Form.Item>

                        <Row gutter={16}>
                            <Col span={12}>
                                <Form.Item 
                                    label={t('product.label.sku')} 
                                    name="sku" 
                                    rules={[{ required: true, message: t('product.msg.req_sku') }]}
                                >
                                    <Input 
                                        placeholder={t('product.placeholder.sku')} 
                                        disabled={isEdit} 
                                        prefix={<BarcodeOutlined className="text-gray-400" />} 
                                        style={{ fontWeight: 'bold', textTransform: 'uppercase' }}
                                    />
                                </Form.Item>
                            </Col>
                            <Col span={12}>
                                <Form.Item 
                                    label={t('product.label.category')} 
                                    name="category" 
                                    rules={[{ required: true, message: t('product.msg.req_cat') }]}
                                >
                                    <Select placeholder={t('product.placeholder.select_cat')} suffixIcon={<AppstoreOutlined className="text-gray-400" />}>
                                        <Option value="Điện thoại">Điện thoại</Option>
                                        <Option value="Laptop">Laptop</Option>
                                        <Option value="Phụ kiện">Phụ kiện</Option>
                                        <Option value="Gia dụng">Gia dụng</Option>
                                    </Select>
                                </Form.Item>
                            </Col>
                        </Row>

                        <Row gutter={16}>
                            <Col span={12}>
                                <Form.Item 
                                    label={t('product.label.price')} 
                                    name="price" 
                                    rules={[{ required: true, message: t('product.msg.req_price') }]}
                                >
                                    <InputNumber 
                                        style={{ width: '100%' }} 
                                        formatter={value => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                                        parser={value => value.replace(/\$\s?|(,*)/g, '')}
                                        addonAfter="₫"
                                        min={0}
                                        placeholder={t('product.placeholder.price')}
                                    />
                                </Form.Item>
                            </Col>
                            <Col span={12}>
                                <Form.Item 
                                    label={t('product.label.unit')} 
                                    name="unit" 
                                    rules={[{ required: true, message: t('product.msg.req_unit') }]}
                                >
                                    <Select>
                                        <Option value="PCS">Cái (PCS)</Option>
                                        <Option value="BOX">Hộp (BOX)</Option>
                                        <Option value="KG">Kg</Option>
                                        <Option value="SET">Bộ (SET)</Option>
                                    </Select>
                                </Form.Item>
                            </Col>
                        </Row>
                    </Col>
                    
                    {/* Cột Phải: Upload Ảnh */}
                    <Col span={8}>
                        <Form.Item label={t('product.label.image')}>
                            <div className="flex flex-col items-center">
                                <Upload
                                    name="avatar"
                                    listType="picture-card"
                                    className="avatar-uploader dark:border-gray-600"
                                    showUploadList={false}
                                    customRequest={customUpload}
                                >
                                    {imageUrl ? (
                                        <img 
                                            src={imageUrl} 
                                            alt="product" 
                                            style={{ width: '100%', height: '100%', objectFit: 'contain', borderRadius: 8 }} 
                                        />
                                    ) : uploadButton}
                                </Upload>
                                <Text type="secondary" className="text-xs mt-2 text-center">
                                    Hỗ trợ: JPG, PNG, WEBP <br/> (Max 2MB)
                                </Text>
                            </div>
                        </Form.Item>
                    </Col>
                </Row>

                {/* Hàng dưới: Tồn kho & Cảnh báo */}
                <div className="bg-gray-50 dark:bg-[#2a2a2a] p-4 rounded-lg border border-dashed border-gray-300 dark:border-gray-600">
                    <Row gutter={16}>
                        <Col span={12}>
                            <Form.Item 
                                label={t('product.label.stock_init')} 
                                name="stockQuantity" 
                                rules={[{ required: true, message: t('product.msg.req_stock') }]}
                                className="mb-0"
                            >
                                <InputNumber 
                                    style={{ width: '100%' }} 
                                    min={0} 
                                    prefix={<NumberOutlined className="text-gray-400 mr-2" />} 
                                />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item 
                                label={t('product.label.min_stock')} 
                                name="minStockLevel"
                                className="mb-0"
                            >
                                <InputNumber 
                                    style={{ width: '100%' }} 
                                    min={0} 
                                    prefix={<AlertOutlined className="text-orange-500 mr-2" />} 
                                    className="border-orange-200 focus:border-orange-500"
                                />
                            </Form.Item>
                        </Col>
                    </Row>
                </div>
            </Form>
        </Modal>
    );
};

export default ProductModal;