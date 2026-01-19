/* eslint-disable no-unused-vars */
import { Modal, Radio, Space, Typography, Button, Tag } from 'antd';
import { FileExcelOutlined, DownloadOutlined } from '@ant-design/icons';
import { useState } from 'react'; // Bỏ useEffect vì không cần thiết nữa
import { useTranslation } from 'react-i18next';

const { Text } = Typography;

const GeneralExportModal = ({ open, onClose, onExport, selectedCount = 0, type = 'product' }) => {
    const { t } = useTranslation();
    
    // Khởi tạo state. Giá trị mặc định sẽ được tính toán lại mỗi khi Modal mount mới (nhờ destroyOnClose)
    // Hoặc ta sẽ xử lý reset trong sự kiện mở Modal.
    const [exportType, setExportType] = useState('all');
    const [loading, setLoading] = useState(false);

    // --- CÁCH FIX LỖI ---
    // Thay vì dùng useEffect, ta dùng hàm này để xử lý khi Modal vừa mở ra.
    // Ant Design Modal hỗ trợ prop `afterOpenChange`.
    const handleAfterOpenChange = (isOpen) => {
        if (isOpen) {
            // Reset state mỗi khi mở modal mà không gây render loop
            setExportType(selectedCount > 0 ? 'selected' : 'all');
        }
    };

    const handleOk = async () => {
        setLoading(true);
        await onExport(exportType);
        setLoading(false);
    };

    return (
        <Modal
            title={
                <Space>
                    <FileExcelOutlined className="text-green-600" />
                    <span>{t('export.modal_title', 'Data Export Options')}</span>
                </Space>
            }
            open={open}
            onCancel={onClose}
            // Fix lỗi ở đây: Sử dụng sự kiện của Antd để reset state an toàn
            afterOpenChange={handleAfterOpenChange}
            footer={[
                <Button key="cancel" onClick={onClose} disabled={loading}>
                    {t('btn.cancel', 'Cancel')}
                </Button>,
                <Button 
                    key="submit" 
                    type="primary" 
                    className="bg-green-600 hover:!bg-green-500 border-green-600"
                    icon={<DownloadOutlined />}
                    loading={loading}
                    onClick={handleOk}
                >
                    {t('btn.confirm_export', 'Confirm Export')}
                </Button>
            ]}
            centered
            // Optional: destroyOnClose={true} giúp dọn dẹp DOM khi đóng, 
            // nhưng với logic handleAfterOpenChange ở trên thì không bắt buộc.
        >
            <div className="py-4">
                <Text type="secondary" className="block mb-4">
                    {t('export.modal_desc', 'Please select the export method you want:')}
                </Text>

                <Radio.Group onChange={(e) => setExportType(e.target.value)} value={exportType} className="w-full">
                    <Space direction="vertical" className="w-full">
                        
                        {/* Option 1: Xuất tất cả */}
                        <Radio value="all" className="p-3 border rounded w-full hover:bg-gray-50 dark:hover:bg-[#333] transition-colors">
                            <div className="flex flex-col ml-2">
                                <span className="font-medium">{t('export.opt_all', 'Export All Data')}</span>
                                <span className="text-xs text-gray-400">
                                    {t('export.opt_all_desc', 'Export all data based on current search filters.')}
                                </span>
                            </div>
                        </Radio>

                        {/* Option 2: Xuất đã chọn */}
                        <Radio 
                            value="selected" 
                            disabled={selectedCount === 0}
                            className={`p-3 border rounded w-full transition-colors ${selectedCount > 0 ? 'hover:bg-gray-50 dark:hover:bg-[#333]' : 'opacity-60'}`}
                        >
                            <div className="flex flex-col ml-2">
                                <span className="font-medium">
                                    {t('export.opt_selected', 'Export Selected Rows Only')} 
                                    {selectedCount > 0 && <Tag color="blue" className="ml-2">{selectedCount}</Tag>}
                                </span>
                                <span className="text-xs text-gray-400">
                                    {selectedCount === 0 
                                        ? t('export.opt_selected_empty', 'Please select data in the table first.') 
                                        : t('export.opt_selected_desc', 'Only export the rows you have selected.')}
                                </span>
                            </div>
                        </Radio>

                    </Space>
                </Radio.Group>
            </div>
        </Modal>
    );
};

export default GeneralExportModal;