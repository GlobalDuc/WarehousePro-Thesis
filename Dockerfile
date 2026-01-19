# --- Giai đoạn 1: Build code React ---
# 👇 THAY ĐỔI Ở ĐÂY: Dùng node:22-alpine thay vì 18
FROM node:22-alpine AS build-stage

WORKDIR /app

COPY package*.json ./

# Thêm flag --legacy-peer-deps để tránh lỗi xung đột thư viện nếu có
RUN npm install --legacy-peer-deps

COPY . .

RUN npm run build

# --- Giai đoạn 2: Chạy web bằng Nginx ---
FROM nginx:alpine AS production-stage

# Lưu ý: Kiểm tra kỹ xem lệnh build tạo ra folder 'dist' hay 'build'
# Với Vite thường là 'dist', Create React App là 'build'
COPY --from=build-stage /app/dist /usr/share/nginx/html

COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]