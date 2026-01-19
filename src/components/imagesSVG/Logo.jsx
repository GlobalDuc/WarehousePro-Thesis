import React from 'react';

// Đây là logo "Smart Cube" (Option 1) - Phong cách công nghệ nhất
const Logo = ({ width = 60, height = 60, color = "#1890ff", className = "" }) => {
  return (
    <svg 
      width={width} 
      height={height} 
      viewBox="0 0 60 60" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg" 
      className={className}
    >
      {/* Khối nền mờ */}
      <path d="M30 2L54.2487 16V44L30 58L5.75129 44V16L30 2Z" fill={color} fillOpacity="0.1"/>
      
      {/* Khung viền */}
      <path d="M30 6L49.9115 17.5V42.5L30 54L10.0885 42.5V17.5L30 6Z" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M30 6V30M30 30L10.0885 42.5M30 30L49.9115 42.5" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
      
      {/* Các điểm nối (Nodes) */}
      <circle cx="30" cy="6" r="3" fill="white"/>
      <circle cx="10" cy="17.5" r="3" fill="white"/>
      <circle cx="50" cy="17.5" r="3" fill="white"/>
      <circle cx="30" cy="30" r="4" fill="white"/>
      
      {/* Mũi tên tăng trưởng */}
      <path d="M36 36L48 22" stroke="white" strokeWidth="3" strokeLinecap="round"/>
      <path d="M48 22L42 22M48 22L48 28" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
};

export default Logo;