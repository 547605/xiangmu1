// 配置：若使用纯前端直接调用 OpenWeatherMap，则把 API_KEY 填入；
// 推荐生产环境用后端代理（见 server.js）
const API_KEY = "YOUR_OPENWEATHERMAP_API_KEY"; // <-- 在本地测试时替换
const USE_PROXY = false; // 若启用代理（server.js），设为 true
const PROXY_BASE = "/api/weather"; // 代理的 base URL

const cityInput = document.getElementById("city-input");
const searchBtn = document.getElementById("search-btn");
const unitToggle = document.getElementById("unit-toggle");
const unitLabel = document.getElementById("unit-label");
const status = document.getElementById("status");
const currentEl = document.getElementById("current");
const forecastEl = document.getElementById("forecast");

let units = "metric"; // metric = Celsius, imperial = Fahrenheit

unitToggle.addEventListener("change", () => {
  units = unitToggle.checked ? "imperial" : "metric";
  unitLabel.textContent = unitToggle.checked ? "°F" : "°C";
  if (cityInput.value.trim()) fetchAndRender(cityInput.value.trim());
});

searchBtn.addEventListener("click", () => {
  const city = cityInput.value.trim();
  if (!city) return alert("请输入城市名");
  fetchAndRender(city);
});
cityInput.addEventListener("keyup", (e) => { if (e.key === "Enter") searchBtn.click(); });

function setStatus(msg) { status.textContent = msg; }
function showError(err){ setStatus("错误: " + err); currentEl.classList.add("hidden"); forecastEl.classList.add("hidden"); }

async function fetchAndRender(city){
  try{
    setStatus("加载中...");
    currentEl.classList.add("hidden");
    forecastEl.classList.add("hidden");

    const data = await fetchWeather(city);
    if (!data) throw new Error("未获得数据");

    renderCurrent(data.current);
    renderForecast(data.forecast);
    setStatus(`显示：${data.current.name}, ${data.current.sys.country}`);
  }catch(err){
    console.error(err);
    showError(err.message || err);
  }
}

// 如果使用代理：一次请求到后端，后端去调用 OpenWeatherMap 并返回合并数据。
// 如果不使用代理：前端分别调用 weather & forecast endpoint。
async function fetchWeather(city){
  if (USE_PROXY){
    const url = `${PROXY_BASE}?city=${encodeURIComponent(city)}&units=${units}`;
    const r = await fetch(url);
    if (!r.ok) throw new Error(`代理错误 ${r.status}`);
    return r.json();
  } else {
    if (!API_KEY || API_KEY === "YOUR_OPENWEATHERMAP_API_KEY") {
      throw new Error("请在 script.js 中设置 API_KEY 或启用代理（USE_PROXY=true）");
    }
    const base = "https://api.openweathermap.org/data/2.5";
    const weatherUrl = `${base}/weather?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=${units}&lang=zh_cn`;
    const forecastUrl = `${base}/forecast?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=${units}&lang=zh_cn`;

    const [wRes, fRes] = await Promise.all([fetch(weatherUrl), fetch(forecastUrl)]);
    if (!wRes.ok) throw new Error(`天气 API 错误 ${wRes.status}`);
    if (!fRes.ok) throw new Error(`预报 API 错误 ${fRes.status}`);
    const w = await wRes.json();
    const f = await fRes.json();
    return { current: w, forecast: f };
  }
}

function renderCurrent(data){
  currentEl.innerHTML = "";
  currentEl.classList.remove("hidden");
  const icon = data.weather?.[0]?.icon;
  const description = data.weather?.[0]?.description || "";
  const temp = Math.round(data.main.temp);
  const feels = Math.round(data.main.feels_like);
  const humidity = data.main.humidity;
  const wind = data.wind.speed;

  const unitSym = units === "metric" ? "°C" : "°F";
  const html = `
    <div class="card current-grid">
      <img src="https://openweathermap.org/img/wn/${icon}@2x.png" alt="${description}" />
      <div class="info">
        <h2>${data.name}, ${data.sys.country}</h2>
        <div style="font-size:22px;font-weight:600">${temp}${unitSym} <span class="kv">感受 ${feels}${unitSym}</span></div>
        <div class="kv">${description} · 湿度 ${humidity}% · 风速 ${wind} ${units==="metric"?"m/s":"mph"}</div>
      </div>
    </div>`;
  currentEl.innerHTML = html;
}

function renderForecast(forecastData){
  // forecastData.list: 每 3 小时一个项。聚合为每天的中位/平均数据显示（取中午附近）
  const list = forecastData.list || [];
  const groups = {};
  list.forEach(item => {
    const d = new Date(item.dt * 1000);
    const key = d.toISOString().slice(0,10);
    if (!groups[key]) groups[key] = [];
    groups[key].push(item);
  });
  const days = Object.keys(groups).slice(0,5); // 取最近 5 天
  if (days.length === 0) { forecastEl.classList.add("hidden"); return; }
  forecastEl.innerHTML = '<div class="card"><h3>5天预报</h3><div class="forecast-row"></div></div>';
  const row = forecastEl.querySelector(".forecast-row");
  const unitSym = units === "metric" ? "°C" : "°F";

  const cards = days.map(dateKey => {
    const items = groups[dateKey];
    // 选中当天 12:00 或最接近中午的条目
    let chosen = items.reduce((a,b) => Math.abs((new Date(a.dt*1000)).getHours()-12) < Math.abs((new Date(b.dt*1000)).getHours()-12) ? a : b);
    const d = new Date(chosen.dt * 1000);
    const icon = chosen.weather?.[0]?.icon;
    const desc = chosen.weather?.[0]?.description || "";
    const temp = Math.round(chosen.main.temp);
    return `
      <div class="day">
        <div style="font-weight:600">${d.toLocaleDateString(undefined,{month:'short',day:'numeric',weekday:'short'})}</div>
        <img src="https://openweathermap.org/img/wn/${icon}.png" alt="${desc}" />
        <div style="margin-top:6px;font-weight:600">${temp}${unitSym}</div>
        <div class="kv">${desc}</div>
      </div>`;
  }).join("");
  row.innerHTML = `<div style="display:flex;gap:12px;flex-wrap:wrap">${cards}</div>`;
  forecastEl.classList.remove("hidden");
}
