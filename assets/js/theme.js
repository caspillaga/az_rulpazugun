/* theme.js — tema ECharts "az" (azules nocturnos) */
(function (AZ) {
  "use strict";
  if (typeof echarts === "undefined") { console.error("ECharts no cargó"); return; }
  const C = AZ.C;
  echarts.registerTheme("az", {
    color: AZ.palette,
    backgroundColor: "transparent",
    textStyle: { fontFamily: "Inter, system-ui, sans-serif", color: C.blanco },
    legend: { textStyle: { color: C.plata }, inactiveColor: "#44577a", icon: "roundRect", itemWidth: 12, itemHeight: 12, itemGap: 16 },
    categoryAxis: {
      axisLine: { lineStyle: { color: C.linea } }, axisTick: { show: false },
      axisLabel: { color: C.plata }, splitLine: { show: false }
    },
    valueAxis: { axisLine: { show: false }, axisLabel: { color: C.plata }, splitLine: { lineStyle: { color: "#1c2f4f" } } },
    tooltip: {
      backgroundColor: "rgba(10,22,44,.97)", borderColor: C.estelar, borderWidth: 1,
      textStyle: { color: C.blanco, fontSize: 13 },
      axisPointer: { lineStyle: { color: C.estelar }, shadowStyle: { color: "rgba(74,144,217,.10)" } }
    }
  });
})(window.AZ);
