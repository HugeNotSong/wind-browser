import os
import sys
import json
import hashlib

def get_data_dir():
    """获取数据存储目录"""
    try:
        if getattr(sys, 'frozen', False):
            base_path = os.path.dirname(sys.executable)
        else:
            base_path = os.path.abspath('.')
    except:
        base_path = os.path.abspath('.')
    
    data_dir = os.path.join(base_path, 'data')
    if not os.path.exists(data_dir):
        os.makedirs(data_dir)
    return data_dir

def get_user_file_path():
    """获取用户数据文件路径"""
    return os.path.join(get_data_dir(), 'user.json')

def load_user():
    """加载用户数据"""
    user_file = get_user_file_path()
    if not os.path.exists(user_file):
        return {
            'username': 'user',
            'password': 'user',
            'avatar': None
        }
    try:
        with open(user_file, 'r', encoding='utf-8') as f:
            return json.load(f)
    except:
        return {
            'username': 'user',
            'password': 'user',
            'avatar': None
        }

def save_user(user_data):
    """保存用户数据"""
    user_file = get_user_file_path()
    try:
        with open(user_file, 'w', encoding='utf-8') as f:
            json.dump(user_data, f, ensure_ascii=False, indent=2)
        return True
    except:
        return False

def verify_password(username, password):
    """验证用户名和密码"""
    user = load_user()
    return user['username'] == username and user['password'] == password

def hash_password(password):
    """简单的密码哈希（生产环境建议使用更安全的方法）"""
    return hashlib.sha256(password.encode()).hexdigest()
