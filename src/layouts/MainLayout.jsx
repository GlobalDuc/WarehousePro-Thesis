/* eslint-disable no-unused-vars */
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { logout, getCurrentUser } from '../services/authService';
import { useState } from 'react';
import {
  MenuFoldOutlined, MenuUnfoldOutlined, SunOutlined, MoonOutlined, GlobalOutlined, ScanOutlined,
  AppstoreAddOutlined, PlusCircleOutlined, UserAddOutlined, ShoppingCartOutlined, 
  TeamOutlined, ImportOutlined, MailOutlined, SnippetsOutlined // 👈 1. Import Icon mới
} from '@ant-design/icons';
import { ConfigProvider, theme, Tooltip, message, Modal, Typography, Card, Row, Col } from 'antd';
import { useTranslation } from 'react-i18next';
import viVN from 'antd/locale/vi_VN';
import enUS from 'antd/locale/en_US';
import { useTheme } from '../context/ThemeContext';
import { APP_THEME } from '../config/themeConfig';

// Import Components
import ProChatWidget from '../components/Chat/ProChatWidget';
import GlobalScannerModal from '../components/common/GlobalScannerModal';
import ScannedProductDetailModal from '../components/product/ScannedProductDetailModal';
import ScannedLocationDetailModal from '../components/warehouse/ScannedLocationDetailModal';
import ComposeEmailModal from '../components/common/ComposeEmailModal'; 

const { Title, Text } = Typography;

const MainLayout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const user = getCurrentUser();
  const { isDarkMode, toggleTheme } = useTheme();
  const { defaultAlgorithm, darkAlgorithm } = theme;
  const { t, i18n } = useTranslation();
  
  // Layout States
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  // Scanner States
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  
  // Quick Action State
  const [isQuickActionOpen, setIsQuickActionOpen] = useState(false);

  // Modal States
  const [scannedSku, setScannedSku] = useState(null);
  const [isProductDetailOpen, setIsProductDetailOpen] = useState(false);
  const [scannedLocationCode, setScannedLocationCode] = useState(null);
  const [isLocationDetailOpen, setIsLocationDetailOpen] = useState(false);
  
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);

  const changeLanguage = () => {
    const nextLang = i18n.language === 'vi' ? 'en' : 'vi';
    i18n.changeLanguage(nextLang);
  };

  const getLinkProps = (path) => {
    const isActive = location.pathname === path;
    const baseClass = "flex items-center gap-3 px-3 py-2 rounded-lg transition-all duration-200 whitespace-nowrap font-medium";
    const className = isActive
      ? `${baseClass} text-white shadow-md shadow-blue-500/20`
      : `${baseClass} text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-[#1f2937] hover:text-gray-900 dark:hover:text-gray-200`;
    const style = isActive ? { backgroundColor: APP_THEME.colors.primary } : {};
    return { className, style };
  };

  const handleViewTransactionFromChat = (transactionId) => {
    navigate(`/transactions?viewId=${transactionId}`);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // 🔥 QUICK ACTION CONFIGURATION
  const quickActions = [
    { 
      key: 'import_goods', 
      label: t('quick.import_goods', 'Import Goods'), 
      icon: <ImportOutlined />, 
      color: '#f59e0b', // Amber
      path: '/transactions', 
      desc: t('quick.desc_import', 'Create Inbound Slip') 
    },
    { 
      key: 'send_email', 
      label: t('quick.send_email', 'Send Email'), 
      icon: <MailOutlined />, 
      color: '#f43f5e',
      path: 'ACTION_OPEN_EMAIL',
      desc: t('quick.desc_email', 'Send quotes, notifications') 
    },
    { 
      key: 'add_product', 
      label: t('quick.add_product', 'Add Product'), 
      icon: <PlusCircleOutlined />, 
      color: '#3b82f6',
      path: '/products', 
      desc: t('quick.desc_product', 'Create new SKU') 
    },
    { 
      key: 'add_partner', 
      label: t('quick.add_partner', 'Add Partner'), 
      icon: <TeamOutlined />, 
      color: '#8b5cf6',
      path: '/partners', 
      desc: t('quick.desc_partner', 'Customer / Supplier') 
    },
  ];

  // Only Admin sees Create User & Manage Templates
  if (user?.role === 'Admin') {
    // 👇 2. Thêm Quick Action cho Email Templates
    quickActions.push({ 
        key: 'email_templates', 
        label: t('quick.email_templates', 'Email Templates'), 
        icon: <SnippetsOutlined />, 
        color: '#10b981', // Emerald
        path: '/email-templates', 
        desc: t('quick.desc_templates', 'Manage email patterns') 
      });

    quickActions.push({ 
      key: 'create_user', 
      label: t('quick.create_user', 'Create User'), 
      icon: <UserAddOutlined />, 
      color: '#ef4444', // Red
      path: '/settings', 
      desc: t('quick.desc_user', 'Grant access rights') 
    });
  }

  // Handle Quick Action Click
  const handleQuickActionClick = (path) => {
    setIsQuickActionOpen(false);
    
    if (path === 'ACTION_OPEN_EMAIL') {
        setIsEmailModalOpen(true);
    } else {
        navigate(path);
    }
  };

  // --- QR SCAN LOGIC ---
  const handleScanSuccess = (code) => {
      console.log("📸 Scan Result:", code);
      if (!code) return;
      setIsScannerOpen(false);

      try {
          if (code.includes('/scan/product/')) {
              const parts = code.split('/scan/product/');
              if (parts.length > 1) {
                  const rawSku = parts[1].split('?')[0].split('#')[0];
                  const sku = decodeURIComponent(rawSku).trim();
                  if (sku) {
                      setScannedSku(sku);
                      setIsProductDetailOpen(true);
                      message.success(t('common.success_scan', 'Product found!'));
                      return;
                  }
              }
          }
          if (code.includes('/warehouse/scan')) {
              const queryPart = code.split('?')[1];
              if (queryPart) {
                  const params = new URLSearchParams(queryPart);
                  const locCode = params.get('code');
                  if (locCode) {
                      const decodedLocCode = decodeURIComponent(locCode).trim();
                      setScannedLocationCode(decodedLocCode);
                      setIsLocationDetailOpen(true);
                      message.success(`Location found: ${decodedLocCode}`);
                      return;
                  }
              }
          }
          if (!code.includes('http') && !code.includes('://')) {
             setScannedSku(code.trim());
             setIsProductDetailOpen(true);
             message.success(t('common.success_scan', 'Product found!'));
             return;
          }
          message.warning(t('common.unknown_qr', "QR Code not supported in this system"));
      } catch (error) {
          console.error("Error processing QR:", error);
          message.error(t('common.invalid_qr', 'Error reading QR code'));
      }
  };

  const sidebarClass = `fixed inset-y-0 left-0 z-50 flex flex-col bg-white dark:bg-[#111827] border-r border-gray-200 dark:border-gray-800 transition-all duration-300 ease-in-out ${collapsed ? 'w-20' : 'w-64'} ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`;

  return (
    <ConfigProvider
      locale={i18n.language === 'en' ? enUS : viVN}
      theme={{
        algorithm: isDarkMode ? darkAlgorithm : defaultAlgorithm,
        token: {
          colorPrimary: APP_THEME.colors.primary,
          colorBgLayout: isDarkMode ? '#0b1120' : '#f3f4f6',
          colorBgContainer: isDarkMode ? '#111827' : '#ffffff',
        },
      }}
    >
      <div className={`flex min-h-screen bg-[#f3f4f6] dark:bg-[#0b1120] text-gray-900 dark:text-gray-100 transition-colors duration-300`} style={{ fontFamily: APP_THEME.fonts.main }}>

        {mobileOpen && <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={() => setMobileOpen(false)}></div>}

        <aside className={sidebarClass}>
          {/* HEADER SIDEBAR */}
          <div className={`p-6 flex items-center ${collapsed ? 'justify-center' : 'gap-3'}`}>
            <div className="text-white p-2 rounded-lg shadow-lg shadow-blue-500/30 flex-shrink-0" style={{ backgroundColor: APP_THEME.colors.primary }}>
              <span className="material-symbols-outlined text-2xl">inventory_2</span>
            </div>
            {!collapsed && (
              <div className="overflow-hidden transition-all duration-300">
                <h1 className="text-lg font-bold text-gray-900 dark:text-white leading-none">{t('app.title', 'Pro System')}</h1>
                <span className="text-xs font-semibold tracking-wider" style={{ color: APP_THEME.colors.primary }}>PRO SYSTEM</span>
              </div>
            )}
          </div>

          {/* MENU */}
          <nav className="flex-1 px-3 space-y-2 mt-4 overflow-y-auto custom-scrollbar">
            {!collapsed && <p className="px-4 text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-2 mt-2">{t('app.group.management', 'Management')}</p>}
            <Link to="/" {...getLinkProps('/')} title={t('app.sidebar.dashboard', 'Dashboard')}>
              <span className="material-symbols-outlined text-2xl">dashboard</span>{!collapsed && <span>{t('app.sidebar.dashboard', 'Dashboard')}</span>}
            </Link>
            <Link to="/reports" {...getLinkProps('/reports')} title={t('app.sidebar.report', 'Reports')}>
              <span className="material-symbols-outlined text-2xl">analytics</span>{!collapsed && <span>{t('app.sidebar.report', 'Reports')}</span>}
            </Link>
            <Link to="/warehouses" {...getLinkProps('/warehouses')} title={t('app.sidebar.warehouse', 'Warehouse')}>
              <span className="material-symbols-outlined text-2xl">warehouse</span>{!collapsed && <span>{t('app.sidebar.warehouse', 'Warehouse')}</span>}
            </Link>
            <Link to="/inventory-report" {...getLinkProps('/inventory-report')} title={t('app.sidebar.inventory_report', 'Inventory')}>
              <span className="material-symbols-outlined text-2xl">inventory_2</span>{!collapsed && <span>{t('app.sidebar.inventory_report', 'Inventory')}</span>}
            </Link>
            <Link to="/products" {...getLinkProps('/products')} title={t('app.sidebar.products', 'Products')}>
              <span className="material-symbols-outlined text-2xl">package_2</span>{!collapsed && <span>{t('app.sidebar.products', 'Products')}</span>}
            </Link>
            <Link to="/transactions" {...getLinkProps('/transactions')} title={t('app.sidebar.transactions', 'Transactions')}>
              <span className="material-symbols-outlined text-2xl">swap_horiz</span>{!collapsed && <span>{t('app.sidebar.transactions', 'Transactions')}</span>}
            </Link>

            <div className="my-2 border-t border-gray-100 dark:border-gray-800"></div>
            {!collapsed && <p className="px-4 text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-2">{t('app.group.partners', 'Partners')}</p>}
            <Link to="/partners" {...getLinkProps('/partners')} title={t('app.sidebar.partners', 'Partners')}>
              <span className="material-symbols-outlined text-2xl">groups</span>{!collapsed && <span>{t('app.sidebar.partners', 'Partners')}</span>}
            </Link>
            <Link to="/debts" {...getLinkProps('/debts')} title={t('app.sidebar.debts', 'Debts')}>
              <span className="material-symbols-outlined text-2xl">account_balance_wallet</span>{!collapsed && <span>{t('app.sidebar.debts', 'Debts')}</span>}
            </Link>

            <div className="my-2 border-t border-gray-100 dark:border-gray-800"></div>
            {!collapsed && <p className="px-4 text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-2">{t('app.group.system', 'System')}</p>}

            {/* 👇 3. Thêm Link Quản lý Mẫu Email vào Sidebar */}
            {user?.role === 'Admin' && (
              <>
                 {/* Email Templates Link */}
                <Link to="/email-templates" {...getLinkProps('/email-templates')} title={t('app.sidebar.email_templates', 'Email Templates')}>
                  <span className="material-symbols-outlined text-2xl">drafts</span>{!collapsed && <span>{t('app.sidebar.email_templates', 'Email Templates')}</span>}
                </Link>

                <Link to="/audit-logs" {...getLinkProps('/audit-logs')} title={t('app.sidebar.audit_logs', 'Audit Logs')}>
                  <span className="material-symbols-outlined text-2xl">history</span>{!collapsed && <span>{t('app.sidebar.audit_logs', 'Audit Logs')}</span>}
                </Link>
                <Link to="/settings" {...getLinkProps('/settings')} title={t('app.sidebar.settings', 'Settings')}>
                  <span className="material-symbols-outlined text-2xl">settings</span>{!collapsed && <span>{t('app.sidebar.settings', 'Settings')}</span>}
                </Link>
              </>
            )}
          </nav>

          {/* Footer Sidebar */}
          <div className="hidden lg:flex justify-center p-2 border-t border-gray-200 dark:border-gray-800">
            <button onClick={() => setCollapsed(!collapsed)} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-[#1f2937] text-gray-500 dark:text-gray-400 hover:text-blue-600 transition-colors">
              {collapsed ? <MenuUnfoldOutlined style={{ fontSize: 20 }} /> : <MenuFoldOutlined style={{ fontSize: 20 }} />}
            </button>
          </div>

          <div className="p-4 border-t border-gray-200 dark:border-gray-800">
            <div className={`flex items-center ${collapsed ? 'justify-center' : 'gap-3'} mb-3`}>
              <div className="w-10 h-10 flex-shrink-0 rounded-full bg-gradient-to-tr from-blue-500 to-purple-500 flex items-center justify-center text-white font-bold shadow-md">
                {user?.fullName?.charAt(0).toUpperCase() || 'U'}
              </div>
              {!collapsed && (
                <div className="overflow-hidden transition-all duration-300">
                  <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{user?.fullName || 'Admin'}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{user?.role || 'Administrator'}</p>
                </div>
              )}
            </div>
            <button onClick={handleLogout} className={`w-full flex items-center ${collapsed ? 'justify-center' : 'gap-2 px-4'} py-2 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-600 transition-all text-sm font-medium`}>
              <span className="material-symbols-outlined text-[20px]">logout</span>{!collapsed && <span>{t('common.logout', 'Logout')}</span>}
            </button>
          </div>
        </aside>

        <main className={`flex-1 h-screen overflow-y-auto bg-[#f3f4f6] dark:bg-[#0b1120] transition-all duration-300 ${collapsed ? 'lg:ml-20' : 'lg:ml-64'}`}>
          <div className="bg-white dark:bg-[#111827] p-4 flex items-center justify-between border-b border-gray-200 dark:border-gray-800 sticky top-0 z-30 shadow-sm h-16">
            <div className="flex items-center gap-3">
              <button onClick={() => setMobileOpen(true)} className="lg:hidden text-gray-600 dark:text-gray-300"><span className="material-symbols-outlined text-3xl">menu</span></button>
              <h1 className="hidden sm:block text-lg font-bold text-gray-900 dark:text-white truncate">{t('app.title', 'Pro System')}</h1>
            </div>
            <div className="flex items-center gap-2 sm:gap-4">
              
              {/* QUICK ACTIONS BUTTON */}
              <Tooltip title={t('common.quick_actions', "Quick Actions")}>
                <button 
                    onClick={() => setIsQuickActionOpen(true)}
                    className="w-10 h-10 rounded-full flex items-center justify-center text-white shadow-lg shadow-purple-500/30 transition-transform active:scale-95 bg-gradient-to-br from-purple-500 to-indigo-600 hover:from-purple-600 hover:to-indigo-700" 
                >
                  <AppstoreAddOutlined style={{ fontSize: 20 }} />
                </button>
              </Tooltip>

              {/* SCANNER BUTTON */}
              <Tooltip title={t('common.scanner', "Scanner")}>
                <button 
                    onClick={() => setIsScannerOpen(true)}
                    className="w-10 h-10 rounded-full flex items-center justify-center text-white shadow-lg shadow-blue-500/30 transition-transform active:scale-95" 
                    style={{ backgroundColor: APP_THEME.colors.primary }}
                >
                  <ScanOutlined style={{ fontSize: 20 }} />
                </button>
              </Tooltip>

              <Tooltip title={i18n.language === 'vi' ? "Switch to English" : "Chuyển tiếng Việt"}>
                <button onClick={changeLanguage} className="w-10 h-10 rounded-full flex items-center justify-center text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-[#1f2937] transition-colors"><GlobalOutlined style={{ fontSize: 20 }} /></button>
              </Tooltip>
              <Tooltip title={isDarkMode ? t('common.light_mode', 'Light Mode') : t('common.dark_mode', 'Dark Mode')}>
                <button onClick={toggleTheme} className="w-10 h-10 rounded-full flex items-center justify-center text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-[#1f2937] transition-colors">{isDarkMode ? <SunOutlined style={{ fontSize: 20 }} /> : <MoonOutlined style={{ fontSize: 20 }} />}</button>
              </Tooltip>
              <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-blue-500 to-purple-500 text-white flex items-center justify-center font-bold shadow-sm cursor-pointer">{user?.fullName?.charAt(0).toUpperCase() || 'U'}</div>
            </div>
          </div>

          <div className="p-4 md:p-8">
            <Outlet />
          </div>
        </main>

        <ProChatWidget onViewDetail={handleViewTransactionFromChat} />

        {/* --- MODALS --- */}
        
        {/* 1. Global Scanner */}
        <GlobalScannerModal 
            open={isScannerOpen} 
            onClose={() => setIsScannerOpen(false)} 
            onScanSuccess={handleScanSuccess} 
        />

        {/* 2. Product Detail */}
        <ScannedProductDetailModal 
            open={isProductDetailOpen} 
            onClose={() => setIsProductDetailOpen(false)} 
            sku={scannedSku} 
        />

        {/* 3. Location Detail */}
        <ScannedLocationDetailModal
            open={isLocationDetailOpen}
            onClose={() => setIsLocationDetailOpen(false)}
            locationCode={scannedLocationCode}
        />

        {/* 🔥 4. QUICK ACTION MODAL */}
        <Modal
            open={isQuickActionOpen}
            onCancel={() => setIsQuickActionOpen(false)}
            footer={null}
            title={<div className="flex items-center gap-2 text-lg"><AppstoreAddOutlined className="text-purple-600" /> {t('common.quick_actions', 'Quick Actions')}</div>}
            centered
            width={600}
            className="rounded-2xl overflow-hidden"
        >
            <div className="pt-4 pb-2">
                <Row gutter={[16, 16]}>
                    {quickActions.map(action => (
                        <Col xs={12} sm={12} key={action.key}>
                            <Card 
                                hoverable 
                                className="h-full border border-gray-200 dark:border-gray-700 dark:bg-[#1f2937] transition-all hover:-translate-y-1 hover:shadow-md"
                                onClick={() => handleQuickActionClick(action.path)}
                                bodyStyle={{ padding: '16px' }}
                            >
                                <div className="flex items-center gap-4">
                                    <div 
                                        className="w-12 h-12 rounded-xl flex items-center justify-center text-white text-xl shadow-sm"
                                        style={{ backgroundColor: action.color }}
                                    >
                                        {action.icon}
                                    </div>
                                    <div className="flex-1 overflow-hidden">
                                        <div className="font-bold text-gray-800 dark:text-gray-100 text-base truncate">{action.label}</div>
                                        <div className="text-xs text-gray-500 dark:text-gray-400 truncate">{action.desc}</div>
                                    </div>
                                </div>
                            </Card>
                        </Col>
                    ))}
                </Row>
            </div>
        </Modal>

        {/* 5. COMPOSE EMAIL MODAL */}
        <ComposeEmailModal 
            open={isEmailModalOpen} 
            onClose={() => setIsEmailModalOpen(false)} 
        />

      </div>
    </ConfigProvider>
  );
};

export default MainLayout;