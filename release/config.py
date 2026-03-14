import os

class Config:
    # 服务器配置
    HOST = '0.0.0.0'  # 监听所有网络接口，允许外部访问
    PORT = 5000       # 默认端口
    DEBUG = False
    
    # 文件浏览配置 - 多个磁盘根目录
    ROOT_DIRS = ['D:\\', 'E:\\']  # 支持的磁盘根目录
    VIRTUAL_ROOT = ''  # 虚拟根目录
    ALLOWED_EXTENSIONS = {
        'audio': ['.mp3', '.wav', '.flac', '.aac', '.ogg', '.m4a', '.wma'],
        'video': ['.mp4', '.avi', '.mkv', '.mov', '.wmv', '.flv', '.webm', '.m4v', '.ts'],
        'image': ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp', '.svg'],
        'document': ['.pdf', '.txt', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx'],
        'code': ['.py', '.js', '.html', '.css', '.java', '.cpp', '.c', '.h', '.json', '.xml']
    }
    
    # 文件大小限制 (MB)
    MAX_PREVIEW_SIZE = 5000
    
    @staticmethod
    def get_file_type(filename):
        ext = os.path.splitext(filename.lower())[1]
        for file_type, extensions in Config.ALLOWED_EXTENSIONS.items():
            if ext in extensions:
                return file_type
        return 'other'
    
    @staticmethod
    def is_previewable(filename):
        file_type = Config.get_file_type(filename)
        return file_type in ['audio', 'video', 'image', 'document', 'code']