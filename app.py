import os
import sys
import socket
import urllib.parse
import secrets
from functools import wraps
from flask import Flask, request, send_file, jsonify, render_template, Response, make_response
from flask_cors import CORS
from config import Config
import mimetypes
import time
from user_manager import load_user, save_user, verify_password, get_data_dir

def resource_path(relative_path):
    """获取资源文件的绝对路径，处理PyInstaller打包后的情况"""
    try:
        base_path = sys._MEIPASS
    except Exception:
        base_path = os.path.abspath(".")
    return os.path.join(base_path, relative_path)

app = Flask(__name__, 
            template_folder=resource_path('templates'), 
            static_folder=resource_path('static'))
CORS(app)
app.config.from_object(Config)
app.secret_key = secrets.token_hex(16)

def login_required(f):
    """登录验证装饰器"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        auth_token = request.cookies.get('auth_token')
        if not auth_token:
            return jsonify({'error': 'Not logged in', 'need_login': True}), 401
        user = load_user()
        expected_token = f"{user['username']}:{user['password']}"
        import hashlib
        if auth_token != hashlib.sha256(expected_token.encode()).hexdigest():
            return jsonify({'error': 'Invalid token', 'need_login': True}), 401
        return f(*args, **kwargs)
    return decorated_function

def get_local_ip():
    """获取本机局域网IP地址"""
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return "127.0.0.1"

def format_file_size(size_bytes):
    """格式化文件大小"""
    if size_bytes == 0:
        return "0 B"
    size_names = ["B", "KB", "MB", "GB", "TB"]
    import math
    i = int(math.floor(math.log(size_bytes, 1024)))
    p = math.pow(1024, i)
    s = round(size_bytes / p, 2)
    return f"{s} {size_names[i]}"

def get_file_info(file_path, virtual_path=None):
    """获取文件信息"""
    try:
        stat = os.stat(file_path)
        name = os.path.basename(file_path)
        return {
            'name': name,
            'path': file_path,
            'size': stat.st_size,
            'size_formatted': format_file_size(stat.st_size),
            'modified': time.strftime('%Y-%m-%d %H:%M:%S', time.localtime(stat.st_mtime)),
            'type': 'directory' if os.path.isdir(file_path) else Config.get_file_type(name),
            'is_dir': os.path.isdir(file_path),
            'extension': os.path.splitext(name)[1].lower(),
            'relative_path': virtual_path
        }
    except Exception as e:
        return None

def resolve_virtual_path(virtual_path):
    """将虚拟路径解析为实际物理路径"""
    if not virtual_path:
        return None
    
    # 虚拟路径格式: D/path 或 E/path
    parts = virtual_path.split('/', 1)
    if len(parts) < 1:
        return None
    
    disk_drive = parts[0].upper()
    sub_path = parts[1] if len(parts) > 1 else ''
    
    # 检查是否在允许的磁盘列表中
    allowed_disks = [d[0].upper() for d in Config.ROOT_DIRS]
    if disk_drive not in allowed_disks:
        return None
    
    # 构建实际路径
    real_path = f"{disk_drive}:\\"
    if sub_path:
        real_path += sub_path.replace('/', '\\')
    
    return os.path.abspath(real_path)

def get_virtual_path(real_path):
    """将实际物理路径转换为虚拟路径"""
    for root_dir in Config.ROOT_DIRS:
        root_dir = os.path.abspath(root_dir)
        if real_path.startswith(root_dir):
            # 提取磁盘盘符
            disk = root_dir[0].upper()
            # 提取相对路径
            rel_path = os.path.relpath(real_path, root_dir)
            # 构建虚拟路径
            if rel_path == '.':
                return disk
            rel_path_fixed = rel_path.replace('\\', '/')
            return f"{disk}/{rel_path_fixed}"
    return None

@app.route('/')
def index():
    """主页"""
    return render_template('index.html')

@app.route('/api/files')
@login_required
def list_files():
    """列出目录内容"""
    virtual_path = request.args.get('path', '')
    
    try:
        # 根目录：显示所有可用的磁盘
        if not virtual_path:
            items = []
            for root_dir in Config.ROOT_DIRS:
                if os.path.exists(root_dir):
                    disk = root_dir[0].upper()
                    items.append({
                        'name': f"{disk}: 盘",
                        'path': root_dir,
                        'size': 0,
                        'size_formatted': '-',
                        'modified': time.strftime('%Y-%m-%d %H:%M:%S', time.localtime(os.path.getmtime(root_dir))),
                        'type': 'directory',
                        'is_dir': True,
                        'extension': '',
                        'relative_path': disk
                    })
            
            items.sort(key=lambda x: x['name'])
            
            return jsonify({
                'current_path': '',
                'full_path': '',
                'items': items,
                'parent': None
            })
        
        # 非根目录：解析虚拟路径
        real_path = resolve_virtual_path(virtual_path)
        if not real_path:
            return jsonify({'error': 'Access denied'}), 403
        
        if not os.path.exists(real_path):
            return jsonify({'error': 'Path not found'}), 404
        
        if not os.path.isdir(real_path):
            return jsonify({'error': 'Not a directory'}), 400
        
        items = []
        for item in os.listdir(real_path):
            item_path = os.path.join(real_path, item)
            item_virtual_path = get_virtual_path(item_path)
            info = get_file_info(item_path, item_virtual_path)
            if info:
                items.append(info)
        
        items.sort(key=lambda x: (not x['is_dir'], x['name'].lower()))
        
        parent = None
        if '/' in virtual_path:
            parent = virtual_path.rsplit('/', 1)[0]
        
        return jsonify({
            'current_path': virtual_path,
            'full_path': real_path,
            'items': items,
            'parent': parent
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/download/<path:filename>')
@login_required
def download_file(filename):
    """下载文件"""
    filename = urllib.parse.unquote(filename)
    
    real_path = resolve_virtual_path(filename)
    if not real_path:
        return jsonify({'error': 'Access denied'}), 403
    
    if not os.path.exists(real_path) or os.path.isdir(real_path):
        return jsonify({'error': 'File not found'}), 404
    
    try:
        return send_file(real_path, as_attachment=True)
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/stream/<path:filename>')
@login_required
def stream_file(filename):
    """流媒体传输（用于音频/视频播放）- 支持边下载边播放"""
    filename = urllib.parse.unquote(filename)
    
    real_path = resolve_virtual_path(filename)
    if not real_path:
        return jsonify({'error': 'Access denied'}), 403
    
    if not os.path.exists(real_path) or os.path.isdir(real_path):
        return jsonify({'error': 'File not found'}), 404
    
    try:
        file_size = os.path.getsize(real_path)
        mime_type, _ = mimetypes.guess_type(real_path)
        
        if mime_type is None:
            mime_type = 'application/octet-stream'
        
        # 处理Range请求（支持断点续传和进度条拖动）
        range_header = request.headers.get('Range', None)
        
        if range_header:
            # 解析Range头
            byte_start, byte_end = 0, None
            try:
                byte_range = range_header.replace('bytes=', '').split('-')
                byte_start = int(byte_range[0])
                if byte_range[1]:
                    byte_end = int(byte_range[1])
            except (ValueError, IndexError):
                pass
            
            if byte_end is None:
                byte_end = file_size - 1
            
            length = byte_end - byte_start + 1
            
            def generate():
                with open(real_path, 'rb') as f:
                    f.seek(byte_start)
                    remaining = length
                    while remaining > 0:
                        chunk_size = min(8192, remaining)
                        data = f.read(chunk_size)
                        if not data:
                            break
                        remaining -= len(data)
                        yield data
            
            response = Response(generate(), 206, mimetype=mime_type)
            response.headers.add('Content-Range', f'bytes {byte_start}-{byte_end}/{file_size}')
            response.headers.add('Accept-Ranges', 'bytes')
            response.headers.add('Content-Length', str(length))
            return response
        else:
            # 普通请求 - 流式传输
            def generate():
                with open(real_path, 'rb') as f:
                    while True:
                        data = f.read(8192)
                        if not data:
                            break
                        yield data
            
            response = Response(generate(), mimetype=mime_type)
            response.headers.add('Accept-Ranges', 'bytes')
            response.headers.add('Content-Length', str(file_size))
            return response
            
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/preview/<path:filename>')
@login_required
def preview_file(filename):
    """预览文件（文本、代码等）"""
    filename = urllib.parse.unquote(filename)
    
    real_path = resolve_virtual_path(filename)
    if not real_path:
        return jsonify({'error': 'Access denied'}), 403
    
    if not os.path.exists(real_path) or os.path.isdir(real_path):
        return jsonify({'error': 'File not found'}), 404
    
    try:
        file_size = os.path.getsize(real_path)
        
        if file_size > Config.MAX_PREVIEW_SIZE * 1024 * 1024:
            return jsonify({'error': 'File too large for preview'}), 413
        
        mime_type, _ = mimetypes.guess_type(real_path)
        
        if mime_type and (mime_type.startswith('text/') or mime_type in ['application/json', 'application/xml']):
            try:
                with open(real_path, 'r', encoding='utf-8') as f:
                    content = f.read()
                return jsonify({
                    'type': 'text',
                    'content': content,
                    'mime_type': mime_type
                })
            except UnicodeDecodeError:
                try:
                    with open(real_path, 'r', encoding='gbk') as f:
                        content = f.read()
                    return jsonify({
                        'type': 'text',
                        'content': content,
                        'mime_type': mime_type
                    })
                except:
                    return jsonify({'error': 'Cannot decode file'}), 500
        
        return jsonify({
            'type': 'binary',
            'mime_type': mime_type or 'application/octet-stream',
            'size': file_size
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/server-info')
@login_required
def server_info():
    """获取服务器信息"""
    return jsonify({
        'ip': get_local_ip(),
        'port': Config.PORT,
        'root_dirs': Config.ROOT_DIRS
    })

@app.route('/api/login', methods=['POST'])
def login():
    """用户登录"""
    data = request.get_json()
    username = data.get('username', '')
    password = data.get('password', '')
    
    if verify_password(username, password):
        user = load_user()
        import hashlib
        auth_token = hashlib.sha256(f"{user['username']}:{user['password']}".encode()).hexdigest()
        
        resp = make_response(jsonify({
            'success': True,
            'user': {
                'username': user['username'],
                'avatar': user.get('avatar')
            }
        }))
        resp.set_cookie('auth_token', auth_token, httponly=True)
        return resp
    else:
        return jsonify({'error': '用户名或密码错误'}), 401

@app.route('/api/user')
@login_required
def get_user():
    """获取用户信息"""
    user = load_user()
    return jsonify({
        'username': user['username'],
        'avatar': user.get('avatar')
    })

@app.route('/api/user', methods=['PUT'])
@login_required
def update_user():
    """更新用户信息"""
    data = request.get_json()
    user = load_user()
    
    current_password = data.get('current_password', '')
    if current_password != user['password']:
        return jsonify({'error': '当前密码错误'}), 400
    
    if 'username' in data and data['username']:
        user['username'] = data['username']
    
    if 'new_password' in data and data['new_password']:
        user['password'] = data['new_password']
    
    if 'avatar' in data:
        user['avatar'] = data['avatar']
    
    if save_user(user):
        import hashlib
        auth_token = hashlib.sha256(f"{user['username']}:{user['password']}".encode()).hexdigest()
        
        resp = make_response(jsonify({
            'success': True,
            'user': {
                'username': user['username'],
                'avatar': user.get('avatar')
            }
        }))
        resp.set_cookie('auth_token', auth_token, httponly=True)
        return resp
    else:
        return jsonify({'error': '保存失败'}), 500

@app.route('/api/logout', methods=['POST'])
def logout():
    """用户登出"""
    resp = make_response(jsonify({'success': True}))
    resp.delete_cookie('auth_token')
    return resp

@app.route('/api/check-auth')
def check_auth():
    """检查登录状态"""
    auth_token = request.cookies.get('auth_token')
    if not auth_token:
        return jsonify({'authenticated': False})
    
    user = load_user()
    import hashlib
    expected_token = hashlib.sha256(f"{user['username']}:{user['password']}".encode()).hexdigest()
    
    if auth_token == expected_token:
        return jsonify({
            'authenticated': True,
            'user': {
                'username': user['username'],
                'avatar': user.get('avatar')
            }
        })
    else:
        return jsonify({'authenticated': False})

if __name__ == '__main__':
    local_ip = get_local_ip()
    print(f"=" * 50)
    print(f"Wind Browser Server Started!")
    print(f"=" * 50)
    print(f"Local URL: http://127.0.0.1:{Config.PORT}")
    print(f"Network URL: http://{local_ip}:{Config.PORT}")
    print(f"Available Disks: {', '.join(Config.ROOT_DIRS)}")
    print(f"=" * 50)
    print(f"Scan QR code or visit Network URL on your phone")
    print(f"=" * 50)
    
    app.run(host=Config.HOST, port=Config.PORT, debug=Config.DEBUG, threaded=True)