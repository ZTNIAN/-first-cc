/**
 * preload.js - Electron 预加载脚本
 *
 * 这个文件在渲染进程（网页）加载之前执行，用于安全地暴露
 * Electron 主进程的功能给渲染进程使用。
 *
 * 为什么需要预加载脚本？
 * - 安全性：直接在网页中访问 Node.js API 是非常危险的
 * - 隔离性：通过 contextBridge 安全地暴露特定功能
 * - 控制性：只暴露必要的 API，而不是全部 Node.js 功能
 */

// 导入 Electron 的两个核心模块：
// contextBridge: 用于安全地将 API 从预加载脚本暴露到网页的 window 对象
// ipcRenderer: 用于从渲染进程向主进程发送消息（IPC 通信）
const { contextBridge, ipcRenderer } = require('electron');

/**
 * 使用 contextBridge.exposeInMainWorld 将自定义 API 暴露到 window.electronAPI
 *
 * 这样在渲染进程（网页）中就可以通过 window.electronAPI 调用这些方法
 * 例如：window.electronAPI.minimizeWindow()
 *
 * 这种方式比直接暴露 ipcRenderer 更安全，因为：
 * 1. 我们只暴露了需要的方法，而不是整个 ipcRenderer
 * 2. 防止恶意网页代码访问其他 IPC 通道
 */
contextBridge.exposeInMainWorld('electronAPI', {
  /**
   * 最小化窗口
   * 向主进程发送 'minimize-window' 消息
   * 主进程收到后会调用 mainWindow.minimize()
   */
  minimizeWindow: () => ipcRenderer.send('minimize-window'),

  /**
   * 关闭窗口
   * 向主进程发送 'close-window' 消息
   * 主进程收到后会调用 mainWindow.close()
   */
  closeWindow: () => ipcRenderer.send('close-window')
});

/**
 * IPC 通信流程说明：
 *
 * 渲染进程（网页）                    主进程（main.js）
 *     |                                    |
 *     |  window.electronAPI.minimizeWindow()  |
 *     |                                    |
 *     |  ipcRenderer.send('minimize-window')  |
 *     |  ────────────────────────────────>  |
 *     |                                    |  ipcMain.on('minimize-window')
 *     |                                    |  mainWindow.minimize()
 *     |                                    |
 *
 * 这种架构确保了：
 * 1. 渲染进程无法直接访问主进程的 API
 * 2. 所有通信都通过受控的 IPC 通道
 * 3. 主进程可以验证和处理所有请求
 */
