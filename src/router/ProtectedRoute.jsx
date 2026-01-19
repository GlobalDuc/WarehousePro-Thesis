import { Navigate } from 'react-router-dom';
import { getCurrentUser } from '../services/authService';
import { Result, Button } from 'antd';

const ProtectedRoute = ({ children, allowedRoles }) => {
  const user = getCurrentUser();

  // 1. Chưa đăng nhập -> Về Login
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // 2. Đã đăng nhập nhưng sai quyền -> Báo lỗi 403
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#fff' }}>
        <Result
          status="403"
          title="403"
          subTitle="Xin lỗi, bạn không có quyền truy cập trang này."
          extra={<Button type="primary" href="/">Về trang chủ</Button>}
        />
      </div>
    );
  }

  // 3. Hợp lệ -> Cho qua
  return children;
};

export default ProtectedRoute;