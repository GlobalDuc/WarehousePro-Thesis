import { useState } from 'react';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import { message } from 'antd';

export const useExcelExport = () => {
    const [exporting, setExporting] = useState(false);

    /**
     * @param {Array} data - Dữ liệu nguồn (mảng object)
     * @param {Array} columns - Cấu hình cột để map dữ liệu ({ title, dataIndex, formatter })
     * @param {String} fileName - Tên file xuất ra
     * @param {String} sheetName - Tên sheet
     */
    const exportToExcel = ({ data, columns, fileName = 'Export.xlsx', sheetName = 'Sheet1' }) => {
        if (!data || data.length === 0) {
            message.warning('Không có dữ liệu để xuất file!');
            return;
        }

        setExporting(true);
        try {
            // 1. Map dữ liệu từ Object phức tạp thành Object phẳng cho Excel
            const mappedData = data.map((item, index) => {
                const row = {};
                columns.forEach(col => {
                    // Ưu tiên dùng formatter nếu có, ngược lại lấy dataIndex
                    // Truyền index vào formatter để làm cột STT
                    const value = col.formatter 
                        ? col.formatter(item, index) 
                        : (col.dataIndex ? item[col.dataIndex] : '');
                    
                    row[col.title] = value;
                });
                return row;
            });

            // 2. Tạo Worksheet
            const worksheet = XLSX.utils.json_to_sheet(mappedData);

            // (Optional) Tự động chỉnh độ rộng cột (Cơ bản)
            // eslint-disable-next-line no-unused-vars
            const wscols = columns.map(c => ({ wch: 20 }));
            worksheet['!cols'] = wscols;

            // 3. Tạo Workbook
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);

            // 4. Xuất file
            const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
            const dataBlob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8' });
            
            saveAs(dataBlob, fileName);
            message.success('Xuất file Excel thành công!');
        } catch (error) {
            console.error('Export Excel Error:', error);
            message.error('Có lỗi xảy ra khi xuất file.');
        } finally {
            setExporting(false);
        }
    };

    return { exportToExcel, exporting };
};