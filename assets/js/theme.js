/* theme.js — tema ECharts "az" (azules nocturnos) */
(function (AZ) {
  "use strict";
  if (typeof echarts === "undefined") { console.error("ECharts no cargó"); return; }
  const C = AZ.C;
  echarts.registerTheme("az", {
    color: AZ.palette,
    backgroundColor: "transparent",
    textStyle: { fontFamily: "Inter, system-ui, sans-serif", color: C.blanco },
    title: { textStyle: { color: C.blanco, fontFamily: "Fraunces, serif" },
             subtextStyle: { color: C.plata } },
    legend: { textStyle: { color: C.plata }, inactiveColor: "#44577a", icon: "roundRect" },
    grid: { borderColor: C.linea },
    categoryAxis: {
      axisLine: { lineStyle: { color: C.linea } },
      axisTick: { lineStyle: { color: C.linea } },
      axisLabel: { color: C.plata },
      splitLine: { show: false, lineStyle: { color: "#1c2f4f" } }
    },
    valueAxis: {
      axisLine: { show: false },
      axisLabel: { color: C.plata },
      splitLine: { lineStyle: { color: "#1c2f4f" } }
    },
    tooltip: {
      backgroundColor: "rgba(10,22,44,.96)",
      borderColor: C.estelar,
      textStyle: { color: C.blanco },
      axisPointer: { lineStyle: { color: C.estelar }, crossStyle: { color: C.estelar } }
    }
  });
})(window.AZ);
