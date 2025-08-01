#!/usr/bin/env python3
"""
简单的HTTP服务器用于运行手势识别沙子模拟器
由于摄像头权限需要HTTPS或localhost环境，此脚本提供本地服务器
"""

import http.server
import socketserver
import webbrowser
import os
import sys

def main():
    port = 8000
    
    try:
        # 创建自定义请求处理器
        handler = http.server.SimpleHTTPRequestHandler
        
        # 创建服务器
        with socketserver.TCPServer(("", port), handler) as httpd:
            print(f"🚀 启动本地服务器")
            print(f"📱 服务器地址: http://localhost:{port}")
            print(f"🎯 手势识别沙子模拟器已启动")
            print(f"⚠️  请确保在浏览器中允许摄像头权限")
            print(f"🛑 按 Ctrl+C 停止服务器")
            print("-" * 50)
            
            # 自动打开浏览器
            try:
                webbrowser.open(f'http://localhost:{port}')
                print(f"🌐 已在默认浏览器中打开应用")
            except:
                print(f"❌ 无法自动打开浏览器，请手动访问: http://localhost:{port}")
            
            # 启动服务器
            httpd.serve_forever()
            
    except KeyboardInterrupt:
        print(f"\n🛑 服务器已停止")
        sys.exit(0)
    except OSError as e:
        if e.errno == 48:  # Address already in use
            print(f"❌ 端口 {port} 已被占用，请尝试其他端口")
            sys.exit(1)
        else:
            print(f"❌ 启动服务器时出错: {e}")
            sys.exit(1)
    except Exception as e:
        print(f"❌ 未知错误: {e}")
        sys.exit(1)

if __name__ == "__main__":
    main()