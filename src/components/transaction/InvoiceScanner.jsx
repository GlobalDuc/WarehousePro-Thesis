import { useState } from 'react';
import { Modal, Upload, Button, message, Spin, Progress, Typography, Empty, theme } from 'antd';
import { UploadOutlined, ScanOutlined, FileImageOutlined, InfoCircleOutlined } from '@ant-design/icons';
import Tesseract from 'tesseract.js';
import stringSimilarity from 'string-similarity';
import { useTranslation } from 'react-i18next'; // 👈 IMPORT

const { Title, Text } = Typography;

const InvoiceScanner = ({ open, onClose, onScanComplete, products }) => {
  const { t } = useTranslation(); // 👈 Init Hook
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('');

  // 1. LẤY MÀU TỪ THEME
  const { token } = theme.useToken();

  const parseInvoiceData = (text) => {
    const lines = text.split('\n');
    const foundItems = [];
    const allProductNames = products.filter(p => p.name).map(p => p.name);

    if (allProductNames.length === 0) {
        message.error(t('ocr.msg.empty_product'));
        return [];
    }

    console.log("--- START OCR ANALYSIS ---");
    lines.forEach((line) => {
      let cleanLine = line.trim().replace(/\s+/g, ' ').replace(/[-—=_]{2,}/g, '');
      if (cleanLine.length < 5) return;

      const numbersMatch = cleanLine.match(/(?<=^|\s)(\d+[.,\d]*)(?=\s|$)/g);
      
      let validNumbers = [];
      if (numbersMatch) {
          validNumbers = numbersMatch
              .map(n => parseFloat(n.replace(/[,.]/g, '')))
              .filter(n => !isNaN(n) && n > 0);
      }

      if (validNumbers.length < 2) return;

      const textOnlyLine = cleanLine.replace(/[0-9.,]/g, ' ').replace(/\s+/g, ' ').trim();
      if (textOnlyLine.length < 3) return;

      const match = stringSimilarity.findBestMatch(textOnlyLine, allProductNames);
      const bestMatch = match.bestMatch;

      if (bestMatch.rating > 0.35) {
          const product = products.find(p => p.name === bestMatch.target);
          validNumbers.sort((a, b) => a - b);
          let qty = validNumbers[0];
          let price = validNumbers[validNumbers.length - 1];

          if (!foundItems.some(i => i.productId === product.id)) {
              foundItems.push({
                  key: Date.now() + Math.random(),
                  productId: product.id,
                  productName: product.name,
                  quantity: qty,
                  unitPrice: price,
                  total: qty * price
              });
          }
      }
    });
    return foundItems;
  };

  const handleUpload = (file) => {
    if (!file.type.startsWith('image/')) {
        message.error(t('ocr.msg.file_type_error'));
        return Upload.LIST_IGNORE;
    }

    setLoading(true);
    setStatusText(t('ocr.status.init'));
    setProgress(0);

    Tesseract.recognize(
      file,
      'eng+vie',
      {
        logger: (m) => {
          if (m.status === 'recognizing text') {
            // Dùng interpolation cho %
            setStatusText(t('ocr.status.reading', { percent: Math.round(m.progress * 100) }));
            setProgress(Math.round(m.progress * 100));
          } else if (m.status === 'initializing tesseract') {
             setStatusText(t('ocr.status.loading_lib'));
          }
        },
      }
    ).then(({ data: { text } }) => {
      setStatusText(t('ocr.status.analyzing'));
      setProgress(100);
      
      setTimeout(() => {
          const items = parseInvoiceData(text);
          if (items.length > 0) {
              message.success(t('ocr.msg.success', { count: items.length }));
              onScanComplete(items);
              onClose();
          } else {
              message.warning({
                  content: t('ocr.msg.not_found'),
                  duration: 5
              });
          }
          setLoading(false);
          setProgress(0);
      }, 500);

    }).catch(err => {
        console.error(err);
        message.error(t('ocr.msg.error'));
        setLoading(false);
    });

    return false;
  };

  return (
    <Modal
      title={
        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <FileImageOutlined style={{ color: token.colorPrimary }} /> 
            {t('ocr.title')}
        </span>
      }
      open={open}
      onCancel={!loading ? onClose : null}
      footer={null}
      centered
      maskClosable={!loading}
      width={500}
    >
      <div style={{ textAlign: 'center', padding: '16px 0' }}>
        {!loading ? (
            <>
                <p 
                    style={{ marginBottom: 24, color: token.colorTextSecondary }}
                    // Dùng dangerouslySetInnerHTML nếu muốn render thẻ <b> từ JSON (hoặc dùng Trans component)
                    // Ở đây làm đơn giản, text plain
                >
                    {t('ocr.desc')}
                </p>
                
                <Upload.Dragger 
                    showUploadList={false} 
                    beforeUpload={handleUpload}
                    accept="image/png, image/jpeg, image/jpg"
                    height={180}
                    style={{ 
                        border: `2px dashed ${token.colorPrimary}`,
                        background: token.colorFillAlter,
                        borderRadius: token.borderRadiusLG
                    }}
                >
                    <p className="ant-upload-drag-icon">
                        <ScanOutlined style={{ fontSize: 56, color: token.colorPrimary }} />
                    </p>
                    <Title level={4} style={{ color: token.colorPrimary, marginBottom: 8 }}>
                        {t('ocr.drag_text')}
                    </Title>
                    <Text type="secondary">{t('ocr.drag_hint')}</Text>
                </Upload.Dragger>
            </>
        ) : (
            <div style={{ padding: '32px 16px' }}>
                <Spin size="large" />
                
                <Title level={5} style={{ marginTop: 24, color: token.colorPrimary }}>
                    {statusText}
                </Title>
                
                <Progress 
                    percent={progress} 
                    status="active" 
                    strokeColor={{ from: token.colorPrimary, to: token.colorSuccess }} 
                />
                
                <p style={{ 
                    marginTop: 16, 
                    fontSize: 12, 
                    color: token.colorTextDescription,
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'center',
                    gap: 4
                }}>
                    <InfoCircleOutlined /> {t('ocr.offline_note')}
                </p>
            </div>
        )}
      </div>
    </Modal>
  );
};

export default InvoiceScanner;