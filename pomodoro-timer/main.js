/**
 * main.js - Electron 主进程入口文件
 *
 * 主进程是 Electron 应用的核心，负责：
 * 1. 创建和管理应用窗口
 * 2. 处理系统级事件（如应用启动、关闭）
 * 3. 管理渲染进程（网页）
 * 4. 处理来自渲染进程的 IPC 消息
 *
 * 主进程 vs 渲染进程：
 * - 主进程：运行 Node.js，可以访问系统 API，管理窗口
 * - 渲染进程：运行网页代码，显示 UI，通过 IPC 与主进程通信
 */

// 导入 Electron 核心模块
// app: 控制应用的生命周期（启动、关闭、激活等）
// BrowserWindow: 创建和管理应用窗口
// ipcMain: 处理来自渲染进程的 IPC 消息
const { app, BrowserWindow, ipcMain } = require('electron');

// path 模块用于处理文件路径，确保在不同操作系统下路径正确
const path = require('path');

// 全局变量保存主窗口引用
// 这样可以在整个文件中访问窗口对象
let mainWindow;

/**
 * 创建主窗口函数
 *
 * 配置窗口的各种属性，包括：
 * - 尺寸限制
 * - 安全设置
 * - 外观样式
 * - 预加载脚本
 */
function createWindow() {
  mainWindow = new BrowserWindow({
    // ========== 窗口尺寸配置 ==========
    width: 400,           // 初始宽度
    height: 600,          // 初始高度
    minWidth: 350,        // 最小宽度限制
    minHeight: 500,       // 最小高度限制

    // ========== 安全配置 ==========
    webPreferences: {
      // preload: 指定预加载脚本路径
      // 预加载脚本在网页加载前执行，用于安全地暴露 API
      preload: path.join(__dirname, 'preload.js'),

      // contextIsolation: 启用上下文隔离
      // 确保预加载脚本和网页运行在不同的上下文中
      // 防止网页代码访问 Node.js API，提高安全性
      contextIsolation: true,

      // nodeIntegration: 禁用 Node.js 集成
      // 网页中不能直接使用 require() 等 Node.js 功能
      // 必须通过预加载脚本暴露的 API 访问
      nodeIntegration: false
    },

    // ========== 外观配置 ==========
    frame: false,         // 无边框窗口（隐藏默认标题栏）
    transparent: true,    // 窗口背景透明
    resizable: true,      // 允许调整窗口大小

    // 应用图标路径
    icon: path.join(__dirname, 'assets/icon.png')
  });

  // 加载渲染进程的 HTML 文件
  // 这个文件包含番茄钟的 UI 界面
  mainWindow.loadFile('renderer/index.html');

  // 窗口关闭事件处理
  // 当窗口关闭时，将 mainWindow 设为 null，释放内存
  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// ========== 应用生命周期事件 ==========

/**
 * app.whenReady(): 等待 Electron 完成初始化
 * .then(createWindow): 初始化完成后创建窗口
 *
 * 这是 Electron 应用的标准启动流程
 */
app.whenReady().then(createWindow);

/**
 * 所有窗口关闭事件
 *
 * macOS 特殊处理：
 * - macOS 应用通常在所有窗口关闭后仍然保持运行
 * - 用户可以通过 Dock 图标重新打开窗口
 *
 * Windows/Linux：
 * - 所有窗口关闭后直接退出应用
 */
app.on('window-all-closed', () => {
  // process.platform 检查当前操作系统
  // 'darwin' 是 macOS 的标识
  if (process.platform !== 'darwin') {
    app.quit(); // 退出应用
  }
});

/**
 * 应用激活事件（macOS 特有）
 *
 * 当用户点击 Dock 图标或切换到应用时触发
 * 如果没有打开的窗口，重新创建一个
 */
app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// ========== IPC 消息处理 ==========

/**
 * 窗口控制 IPC 处理
 *
 * IPC (Inter-Process Communication) 进程间通信
 *
 * 渲染进程通过 preload.js 暴露的 API 发送消息
 * 主进程在这里监听并处理这些消息
 *
 * 通信流程：
 * 渲染进程 -> ipcRenderer.send('minimize-window')
 * 主进程 -> ipcMain.on('minimize-window', handler)
 * 主进程 -> mainWindow.minimize()
 */

// 最小化窗口
ipcMain.on('minimize-window', () => {
  if (mainWindow) mainWindow.minimize();
});

// 关闭窗口
ipcMain.on('close-window', () => {
  if (mainWindow) mainWindow.close();
});

/**
 * 总结：main.js 的职责
 *
 * 1. 应用启动：创建窗口，加载 UI
 * 2. 生命周期管理：处理启动、关闭、激活等事件
 * 3. 窗口管理：最小化、关闭等操作
 * 4. IPC 通信：接收渲染进程的消息并执行相应操作
 *
 * 这个文件是应用的"大脑"，协调各个部分的工作
 */
