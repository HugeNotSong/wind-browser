from config import Config
import sys

sys.path.insert(0, '.')

print("Testing config load:")
print(f"Config.ROOT_DIRS = {Config.ROOT_DIRS}")
print()

# 模拟 list_files 函数的根目录处理逻辑
print("Testing root directory logic:")
items = []
for root_dir in Config.ROOT_DIRS:
    import os
    if os.path.exists(root_dir):
        disk = root_dir[0].upper()
        items.append({
            'name': f"{disk}: 盘",
            'path': root_dir,
            'is_dir': True,
            'relative_path': disk
        })

print(f"Items to return: {items}")
print()

# 现在直接运行 Flask app 的一小部分来测试
print("Testing app.py import:")
try:
    from app import app, list_files
    print("app imported successfully")
except Exception as e:
    print(f"Error importing app: {e}")
    import traceback
    traceback.print_exc()
