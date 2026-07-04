const API_BASE = "https://api.coingecko.com/api/v3";
const TREND_THRESHOLD_PCT = 0.5;
const API_KEY_STORAGE = "coingecko_demo_api_key";

const coinSelect = document.getElementById("coinSelect");
const apiKeyInput = document.getElementById("apiKey");
const priceNowEl = document.getElementById("priceNow");
const stateBadgeEl = document.getElementById("stateBadge");
const changePctEl = document.getElementById("changePct");
const chartMessageEl = document.getElementById("chartMessage");
const chartCanvas = document.getElementById("chart");

let chart;

const savedKey = localStorage.getItem(API_KEY_STORAGE);
if (savedKey) apiKeyInput.value = savedKey;

apiKeyInput.addEventListener("change", () => {
  localStorage.setItem(API_KEY_STORAGE, apiKeyInput.value.trim());
  loadChart();
});
coinSelect.addEventListener("change", loadChart);

async function fetchMarketChart(coinId, apiKey) {
  const url = `${API_BASE}/coins/${coinId}/market_chart?vs_currency=usd&days=1`;
  const headers = apiKey ? { "x-cg-demo-api-key": apiKey } : {};
  const res = await fetch(url, { headers });
  if (!res.ok) {
    throw new Error(`CoinGecko request failed (${res.status})`);
  }
  return res.json();
}

function classifyTrend(changePct) {
  if (changePct > TREND_THRESHOLD_PCT) return "bullish";
  if (changePct < -TREND_THRESHOLD_PCT) return "bearish";
  return "neutral";
}

function trendColor(state) {
  return { bullish: "#2ecc71", bearish: "#e74c3c", neutral: "#9aa1ac" }[state];
}

function renderChart(labels, prices, state) {
  const color = trendColor(state);
  if (chart) {
    chart.destroy();
  }
  chart = new Chart(chartCanvas, {
    type: "line",
    data: {
      labels,
      datasets: [
        {
          data: prices,
          borderColor: color,
          backgroundColor: color + "22",
          borderWidth: 2,
          pointRadius: 0,
          fill: true,
          tension: 0.25,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: "#9aa1ac", maxTicksLimit: 8 }, grid: { color: "#2a2e38" } },
        y: { ticks: { color: "#9aa1ac" }, grid: { color: "#2a2e38" } },
      },
    },
  });
}

async function loadChart() {
  const coinId = coinSelect.value;
  const apiKey = apiKeyInput.value.trim();
  chartMessageEl.textContent = "Loading...";

  try {
    const data = await fetchMarketChart(coinId, apiKey);
    const points = data.prices;
    const prices = points.map((p) => p[1]);
    const labels = points.map((p) =>
      new Date(p[0]).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    );

    const first = prices[0];
    const last = prices[prices.length - 1];
    const changePct = ((last - first) / first) * 100;
    const state = classifyTrend(changePct);

    priceNowEl.textContent = `$${last.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
    changePctEl.textContent = `${changePct >= 0 ? "+" : ""}${changePct.toFixed(2)}% (24h)`;
    stateBadgeEl.textContent = state.toUpperCase();
    stateBadgeEl.className = `badge badge--${state}`;

    renderChart(labels, prices, state);
    chartMessageEl.textContent = "";
  } catch (err) {
    priceNowEl.textContent = "--";
    changePctEl.textContent = "";
    stateBadgeEl.textContent = "NEUTRAL";
    stateBadgeEl.className = "badge badge--neutral";
    chartMessageEl.textContent = err.message || "Failed to load chart data.";
  }
}

loadChart();
