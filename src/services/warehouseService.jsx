import axiosClient from './axiosClient';

const WAREHOUSE_API_URL = '/Warehouses'; 

// 1. WAREHOUSE APIS
export const getWarehouses = async () => {
  const response = await axiosClient.get(WAREHOUSE_API_URL);
  return response.data;
};

export const createWarehouse = async (data) => {
  const response = await axiosClient.post(WAREHOUSE_API_URL, data);
  return response.data;
};

// 2. LOCATION MANAGEMENT APIS 
export const addLocation = async (warehouseId, data) => {
  const response = await axiosClient.post(`${WAREHOUSE_API_URL}/${warehouseId}/locations`, data);
  return response.data;
};

export const generateLocations = async (warehouseId, data) => {
  const response = await axiosClient.post(`${WAREHOUSE_API_URL}/${warehouseId}/locations/generate`, data);
  return response.data;
};

export const deleteLocation = async (id) => {
    return await axiosClient.delete(`${WAREHOUSE_API_URL}/locations/${id}`);
};

// 3. LOCATION INFO APIS
export const getLocationByCode = async (code) => {
    const response = await axiosClient.get(`/Locations/code/${code}`);
    return response.data;
};

export const getLocationInventory = async (id) => {
    const response = await axiosClient.get(`/Locations/${id}/inventory`);
    return response.data;
};

export const checkStockLocation = async (productId) => {
    const response = await axiosClient.get(`${WAREHOUSE_API_URL}/check-stock/${productId}`);
    return response.data;
};


export const getInventoryByProduct = async (sku) => {
    // API trả về danh sách tồn kho chi tiết theo SKU
    const response = await axiosClient.get(`/Inventories/product/${sku}`);
    return response.data;
};

// 4. INVENTORY ADJUST & TRANSFER
export const adjustInventory = async (data) => {
    const response = await axiosClient.post(`${WAREHOUSE_API_URL}/inventory/adjust`, data);
    return response.data;
};

export const transferStock = async (data) => {
    const response = await axiosClient.post(`/Transactions/transfer`, data);
    return response.data;
};

// 5. WAREHOUSE TASK APIS
export const getTasksByLocation = async (locationId) => {
    const response = await axiosClient.get(`/WarehouseTasks/by-location/${locationId}`);
    return response.data;
};

export const executeTask = async (taskId) => {
    const response = await axiosClient.post(`/WarehouseTasks/execute/${taskId}`);
    return response.data;
};

export const createDummyTask = async (data) => {
    const response = await axiosClient.post(`/WarehouseTasks/create-dummy`, data);
    return response.data;
};