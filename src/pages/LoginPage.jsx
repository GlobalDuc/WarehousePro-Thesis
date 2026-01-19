import React, { useState } from 'react';
import { Form, Input, Button, Typography, Checkbox, ConfigProvider, theme, message } from 'antd';
import { UserOutlined, LockOutlined, QrcodeOutlined, KeyOutlined, SunOutlined, MoonOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { login } from '../services/authService';
import Logo from '../components/imagesSVG/Logo';
import { useTheme } from '../context/ThemeContext'; // 👇 Import Context
import './Login/LoginPage.scss';

const { Title, Text, Link } = Typography;

const LoginPage = () => {
  const navigate = useNavigate();
  
  // 👇 1. Lấy State từ Context
  const { isDarkMode, toggleTheme } = useTheme();
  
  // 👇 2. Lấy Algorithm của Antd
  const { defaultAlgorithm, darkAlgorithm } = theme;

  const [loading, setLoading] = useState(false);
  const [loginType, setLoginType] = useState('password'); 
  const [form] = Form.useForm();

  const onFinish = async (values) => {
    setLoading(true);
    try {
      await login(values.username, values.password);
      message.success('Đăng nhập thành công!');
      navigate('/');
    } catch {
      form.setFields([
        {
          name: 'password',
          errors: ['Tài khoản hoặc mật khẩu không chính xác!'],
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  // 👇 CSS Động cho Background (Vì nó nằm ngoài ConfigProvider của Card)
  const containerStyle = {
    backgroundColor: isDarkMode ? '#0f172a' : '#f0f2f5', // Slate-900 vs Gray-100
    backgroundImage: isDarkMode 
      ? 'radial-gradient(at 50% 50%, #1e293b 0px, transparent 50%), radial-gradient(at 100% 0%, #0f172a 0px, transparent 50%)' 
      : 'url("/assets/login-bg-light.svg")', // Nếu bạn có ảnh nền
    backgroundSize: 'cover',
    color: isDarkMode ? '#fff' : '#000'
  };

  return (
    <ConfigProvider
      theme={{
        // 👇 3. Đảo chiều Sáng/Tối tự động cho các Component Antd (Input, Button, Card...)
        algorithm: isDarkMode ? darkAlgorithm : defaultAlgorithm,
        token: {
          colorPrimary: '#1890ff',
          borderRadius: 8,
          fontFamily: "'Inter', sans-serif",
          // Tùy chỉnh màu nền Card cho khớp với Dark Mode
          colorBgContainer: isDarkMode ? '#1e293b' : '#ffffff', 
        },
      }}
    >
      <div className={`login-container ${isDarkMode ? 'dark-mode' : ''}`} style={containerStyle}>
        
        {/* 👇 4. Nút chuyển đổi Theme (Góc trên phải) */}
        <div className="theme-toggle-btn">
          <Button 
            shape="circle" 
            icon={isDarkMode ? <SunOutlined /> : <MoonOutlined />} 
            onClick={toggleTheme}
            size="large"
            style={{ 
                backgroundColor: isDarkMode ? 'rgba(255,255,255,0.1)' : '#fff',
                border: 'none',
                color: isDarkMode ? '#fbbf24' : '#64748b',
                boxShadow: '0 2px 8px rgba(0,0,0,0.15)'
            }}
          />
        </div>

        {/* Card Đăng Nhập Chính */}
        <div className="login-card animate-fade-up" style={{ 
            // Override style card để ăn nhập với ConfigProvider
            backgroundColor: isDarkMode ? '#1e293b' : '#ffffff',
            boxShadow: isDarkMode ? '0 10px 40px rgba(0,0,0,0.6)' : '0 10px 40px rgba(0,0,0,0.08)'
        }}>

          {/* Header Branding */}
          <div className="brand-header">
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 15 }}>
              <Logo
                width={80}
                height={80}
                className="brand-logo animate-fade-up"
              />
            </div>
            {/* Title tự động đổi màu theo ConfigProvider, nhưng ta chỉnh lại chút cho đẹp */}
            <Title level={3} style={{ margin: '0 0 5px 0', color: isDarkMode ? '#fff' : '#000' }}>
              Warehouse Pro
            </Title>
            <Text type="secondary" style={{ color: isDarkMode ? '#94a3b8' : undefined }}>
              Hệ thống quản trị kho thông minh AI
            </Text>
          </div>

          {/* Tab Switcher */}
          <div className="auth-tabs" style={{ backgroundColor: isDarkMode ? '#0f172a' : '#f5f5f5' }}>
            <div
              className={`auth-tab ${loginType === 'password' ? 'active' : ''}`}
              onClick={() => setLoginType('password')}
              style={{ 
                  color: loginType === 'password' 
                    ? '#1890ff' 
                    : (isDarkMode ? '#94a3b8' : '#666'),
                  backgroundColor: loginType === 'password' 
                    ? (isDarkMode ? '#1e293b' : '#fff') 
                    : 'transparent'
              }}
            >
              <KeyOutlined style={{ marginRight: 8 }} /> Mật khẩu
            </div>
            <div
              className={`auth-tab ${loginType === 'qr' ? 'active' : ''}`}
              onClick={() => setLoginType('qr')}
              style={{ 
                  color: loginType === 'qr' 
                    ? '#1890ff' 
                    : (isDarkMode ? '#94a3b8' : '#666'),
                  backgroundColor: loginType === 'qr' 
                    ? (isDarkMode ? '#1e293b' : '#fff') 
                    : 'transparent'
              }}
            >
              <QrcodeOutlined style={{ marginRight: 8 }} /> Mã QR
            </div>
          </div>

          {/* Nội dung Form */}
          {loginType === 'password' ? (
            <Form
              form={form}
              name="login_form"
              layout="vertical"
              size="large"
              onFinish={onFinish}
              autoComplete="off"
              className="animate-fade-up"
            >
              <Form.Item
                name="username"
                rules={[{ required: true, message: 'Vui lòng nhập tài khoản!' }]}
              >
                <Input
                  prefix={<UserOutlined style={{ color: isDarkMode ? '#94a3b8' : '#bfbfbf' }} />}
                  placeholder="Tên đăng nhập / Email"
                  className="custom-input"
                  style={{ backgroundColor: isDarkMode ? '#0f172a' : '#fff', borderColor: isDarkMode ? '#334155' : undefined }}
                />
              </Form.Item>

              <Form.Item
                name="password"
                rules={[{ required: true, message: 'Vui lòng nhập mật khẩu!' }]}
              >
                <Input.Password
                  prefix={<LockOutlined style={{ color: isDarkMode ? '#94a3b8' : '#bfbfbf' }} />}
                  placeholder="Mật khẩu"
                  className="custom-input"
                  style={{ backgroundColor: isDarkMode ? '#0f172a' : '#fff', borderColor: isDarkMode ? '#334155' : undefined }}
                />
              </Form.Item>

              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 24 }}>
                <Form.Item name="remember" valuePropName="checked" noStyle>
                  <Checkbox style={{ color: isDarkMode ? '#cbd5e1' : undefined }}>Ghi nhớ tôi</Checkbox>
                </Form.Item>
                <Link href="#" style={{ fontSize: 14, color: '#1890ff' }}>Quên mật khẩu?</Link>
              </div>

              <Form.Item style={{ marginBottom: 0 }}>
                <Button
                  type="primary"
                  htmlType="submit"
                  block
                  loading={loading}
                  style={{ height: 48, fontSize: 16, fontWeight: 600, boxShadow: '0 4px 14px 0 rgba(24, 144, 255, 0.39)' }}
                >
                  Đăng Nhập
                </Button>
              </Form.Item>
            </Form>
          ) : (
            /* UI QUÉT QR CODE */
            <div className="qr-section">
              <div className="qr-frame" style={{ borderColor: isDarkMode ? '#1890ff' : '#000' }}>
                <div className="qr-scanner-line"></div>
                {/* Giả lập QR Image hoặc Component */}
                <div style={{ width: '100%', height: '100%', background: isDarkMode ? '#fff' : 'transparent', opacity: 0.1 }}></div> 
              </div>
              <Text strong style={{ fontSize: 16, color: isDarkMode ? '#fff' : undefined }}>Quét mã để đăng nhập nhanh</Text>
              <Text type="secondary" style={{ marginTop: 8, textAlign: 'center', color: isDarkMode ? '#94a3b8' : undefined }}>
                Sử dụng ứng dụng Warehouse Mobile để quét mã QR này.
              </Text>
            </div>
          )}

          <div style={{ marginTop: 30, textAlign: 'center', fontSize: 12, color: isDarkMode ? '#64748b' : '#8c8c8c' }}>
            © 2025 Warehouse Pro. Ver 1.0.0
          </div>
        </div>

        {/* Footer Copyright */}
        <div className="footer-copyright" style={{ color: isDarkMode ? '#64748b' : '#fff' }}>
          Developed by <strong>Trịnh Văn Đức</strong> - ITITIU21182
        </div>
      </div>
    </ConfigProvider>
  );
};

export default LoginPage;