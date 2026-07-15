// 简单代理：把请求转发到 OpenWeatherMap，避免在前端暴露 API Key
// 使用方法：
//   export OWM_API_KEY=your_key
//   node server.js
//
// 访问示例： GET /api/weather?city=Beijing&units=metric

const express = require('express');
const fetch = require('node-fetch');
const app = express();
const PORT = process.env.PORT || 3000;
const API_KEY = process.env.OWM_API_KEY;

if (!API_KEY) {
  console.warn("警告：未设置 OWM_API_KEY 环境变量，代理将无法工作。");
}

app.get('/api/weather', async (req, res) => {
  try {
    const city = req.query.city;
    const units = req.query.units || 'metric';
    if (!city) return res.status(400).json({error: 'city 参数缺失'});

    const base = "https://api.openweathermap.org/data/2.5";
    const weatherUrl = `${base}/weather?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=${units}&lang=zh_cn`;
    const forecastUrl = `${base}/forecast?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=${units}&lang=zh_cn`;

    const [wRes, fRes] = await Promise.all([fetch(weatherUrl), fetch(forecastUrl)]);
    if (!wRes.ok) return res.status(wRes.status).send(await wRes.text());
    if (!fRes.ok) return res.status(fRes.status).send(await fRes.text());
    const w = await wRes.json();
    const f = await fRes.json();
    res.json({ current: w, forecast: f });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: '内部错误' });
  }
});

app.listen(PORT, () => {
  console.log(`Proxy server running on http://localhost:${PORT}`);
});
