/* theme.js — tema ECharts "az" (fondo blanco, azules, acentos flúor) */
(function (AZ) {
  "use strict";
  if (typeof echarts === "undefined") { console.error("ECharts no cargó"); return; }
  const C = AZ.C;
  echarts.registerTheme("az", {
    color: AZ.palette,
    backgroundColor: "transparent",
    textStyle: { fontFamily: "IBM Plex Sans, system-ui, sans-serif", color: C.texto },
    legend: { textStyle: { color: C.texto2 }, inactiveColor: "#C5CEDD", icon: "rect",
      itemWidth: 12, itemHeight: 12, itemGap: 16 },
    categoryAxis: {
      axisLine: { lineStyle: { color: C.linea } },
      axisTick: { show: false },
      axisLabel: { color: C.texto2 },
      splitLine: { show: false }
    },
    valueAxis: {
      axisLine: { show: false },
      axisLabel: { color: C.texto2 },
      splitLine: { lineStyle: { color: C.linea2 } }
    },
    tooltip: {
      backgroundColor: "#fff", borderColor: C.linea, borderWidth: 1,
      textStyle: { color: C.texto, fontSize: 13 },
      extraCssText: "box-shadow:4px 4px 0 rgba(11,31,75,.9);border-radius:0;border:1.5px solid #0B1F4B;",
      axisPointer: { lineStyle: { color: C.celeste }, shadowStyle: { color: "rgba(29,78,216,.06)" } }
    }
  });
})(window.AZ);
