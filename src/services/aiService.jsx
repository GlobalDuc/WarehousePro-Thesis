import axiosClient from './axiosClient';

export const processAICommand = async (text, groupId) => {
    try {

        if (!groupId) {
            throw new Error("Lỗi: GroupId bị thiếu!");
        }

        const response = await axiosClient.post('/Chat/ask',
            { 
                text: text,
                GroupId: groupId 
            },
            { timeout: 120000 }
        );

        return response.data;

    } catch (error) {
        console.error("AI Service Error:", error);
        if (error.code === 'ECONNABORTED') {
            return {
                message: "AI đang suy nghĩ quá lâu. Thử lại sau nhé!",
                type: 'text',
                sender: 'bot'
            };
        }
        return {
            message: "Hệ thống AI đang bận hoặc lỗi kết nối.",
            type: 'text',
            sender: 'bot'
        };
    }
};