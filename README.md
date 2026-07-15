# Weather Dashboard

一个简单的天气仪表板示例，包含前端静态页面和可选的 Node.js 后端代理（用于隐藏 OpenWeatherMap API Key）。

功能：
- 搜索城市并显示当前天气（温度、描述、风速、湿度）
- 5 天预报（基于 OpenWeatherMap 3 小时预报聚合）
- 摄氏/华氏切换

运行方式：

1) 纯静态前端（快速演示）

- 打开 `script.js`，将 `API_KEY` 填为你在 OpenWeatherMap (https://openweathermap.org/) 注册得到的 API Key。
- 直接在浏览器打开 `index.html`（或用任何静态服务器）。

缺点：API Key 会暴露在前端，不适合生产环境。

2) 使用后端代理（推荐）

- 安装依赖：在包含 `server.js` 的目录运行：

    npm install

- 设置环境变量：

    export OWM_API_KEY=你的_openweathermap_key  (Linux/macOS)
    set OWM_API_KEY=你的_openweathermap_key  (Windows cmd)

- 启动服务器：

    npm start

- 在 `script.js` 中把 `USE_PROXY = true`，或直接让前端调用 `/api/weather`。

注意：如果前端与代理在不同 host/port 上运行，请确保代理返回正确的 CORS 头或把前端和代理部署到同一 origin。

许可：MIT
