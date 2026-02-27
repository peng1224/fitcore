"use strict";
const common_vendor = require("../../common/vendor.js");
const _sfc_main = {
  __name: "index",
  setup(__props) {
    const tdee = common_vendor.ref(2e3);
    const dailyIntakeKcal = common_vendor.ref(0);
    const dailyBurnKcal = common_vendor.ref(0);
    const dailyNutrients = common_vendor.ref({ carbs: 0, protein: 0, fat: 0 });
    const currentDate = common_vendor.ref("");
    const remainingKcal = common_vendor.computed(() => {
      const res = tdee.value - dailyIntakeKcal.value + dailyBurnKcal.value;
      return res;
    });
    const getPercent = (val, target) => {
      const p = val / target * 100;
      return (p > 100 ? 100 : p) + "%";
    };
    const initDashboardData = () => {
      try {
        const savedTdee = common_vendor.index.getStorageSync("user_tdee");
        if (savedTdee)
          tdee.value = savedTdee;
        const history = common_vendor.index.getStorageSync("intake_history") || [];
        const totals = history.reduce((acc, item) => {
          var _a, _b, _c;
          acc.kcal += Number(item.kcal) || 0;
          acc.carbs += Number((_a = item.nutrients) == null ? void 0 : _a.carbs) || 0;
          acc.protein += Number((_b = item.nutrients) == null ? void 0 : _b.protein) || 0;
          acc.fat += Number((_c = item.nutrients) == null ? void 0 : _c.fat) || 0;
          return acc;
        }, { kcal: 0, carbs: 0, protein: 0, fat: 0 });
        dailyIntakeKcal.value = totals.kcal;
        dailyNutrients.value = {
          carbs: Math.round(totals.carbs),
          protein: Math.round(totals.protein),
          fat: Math.round(totals.fat)
        };
        const savedBurn = common_vendor.index.getStorageSync("today_workout_total") || common_vendor.index.getStorageSync("today_burn_total");
        dailyBurnKcal.value = savedBurn || 0;
      } catch (e) {
        common_vendor.index.__f__("error", "at pages/index/index.vue:154", "Data Load Error:", e);
      }
      updateCurrentDate();
    };
    const updateCurrentDate = () => {
      const now = /* @__PURE__ */ new Date();
      const days = ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"];
      currentDate.value = `${now.getMonth() + 1}月${now.getDate()}日 ${days[now.getDay()]}`;
    };
    const formatNumber = (num) => {
      if (num === void 0 || num === null)
        return 0;
      return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    };
    const navTo = (page) => {
      common_vendor.index.switchTab({ url: `/pages/${page}/${page}` });
    };
    const navToHistory = () => {
      common_vendor.index.vibrateShort({
        // 指定震动样式（仅部分平台支持，如微信小程序）
        type: "heavy",
        success: () => common_vendor.index.__f__("log", "at pages/index/index.vue:182", "Heavy feedback")
      });
      setTimeout(() => {
        common_vendor.index.navigateTo({
          url: "/pages/history/history"
        });
      }, 100);
    };
    common_vendor.onShow(() => {
      initDashboardData();
    });
    common_vendor.onMounted(() => {
      initDashboardData();
      common_vendor.index.$on("intake-updated", initDashboardData);
      common_vendor.index.$on("workout-updated", initDashboardData);
      common_vendor.index.$on("metrics-updated", initDashboardData);
    });
    common_vendor.onUnmounted(() => {
      common_vendor.index.$off("intake-updated");
      common_vendor.index.$off("workout-updated");
      common_vendor.index.$off("metrics-updated");
    });
    const forceSyncYesterday = async () => {
      const yesterday = /* @__PURE__ */ new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().split("T")[0];
      common_vendor.index.setStorageSync("last_data_date", yesterdayStr);
      common_vendor.index.showLoading({ title: "正在模拟归档..." });
      try {
        const app = getApp();
        if (app && typeof app.checkAndUploadYesterday === "function") {
          await app.checkAndUploadYesterday();
          common_vendor.index.hideLoading();
          common_vendor.index.showModal({
            title: "同步尝试完成",
            content: "请前往云数据库 history 表检查是否新增了数据，并刷新 history 页面查看。",
            showCancel: false
          });
        } else {
          throw new Error("未找到 checkAndUploadYesterday 方法");
        }
      } catch (e) {
        common_vendor.index.hideLoading();
        common_vendor.index.showToast({ title: "执行失败: " + e.message, icon: "none" });
        common_vendor.index.__f__("error", "at pages/index/index.vue:246", e);
      }
    };
    return (_ctx, _cache) => {
      return {
        a: common_vendor.t(currentDate.value),
        b: common_vendor.t(formatNumber(remainingKcal.value)),
        c: common_vendor.t(formatNumber(dailyIntakeKcal.value)),
        d: common_vendor.t(formatNumber(dailyBurnKcal.value)),
        e: common_vendor.t(dailyNutrients.value.carbs),
        f: getPercent(dailyNutrients.value.carbs, 250),
        g: common_vendor.t(dailyNutrients.value.protein),
        h: getPercent(dailyNutrients.value.protein, 120),
        i: common_vendor.t(dailyNutrients.value.fat),
        j: getPercent(dailyNutrients.value.fat, 70),
        k: common_vendor.o(navToHistory),
        l: common_vendor.o(($event) => navTo("intake")),
        m: common_vendor.o(($event) => navTo("training")),
        n: common_vendor.o(forceSyncYesterday)
      };
    };
  }
};
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["__scopeId", "data-v-1cf27b2a"]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/pages/index/index.js.map
