"use strict";
Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
const common_vendor = require("./common/vendor.js");
if (!Math) {
  "./pages/index/index.js";
  "./pages/intake/intake.js";
  "./pages/training/training.js";
  "./pages/profile/profile.js";
  "./pages/tools/food-importer/food-importer.js";
  "./pages/history/history.js";
}
const _sfc_main = {
  onLaunch: function() {
    common_vendor.index.__f__("log", "at App.vue:4", "App Launch");
  },
  onShow: function() {
    this.checkAndUploadYesterday();
  },
  onHide: function() {
    common_vendor.index.__f__("log", "at App.vue:11", "App Hide");
  },
  methods: {
    async checkAndUploadYesterday() {
      const userInfo = common_vendor.index.getStorageSync("user_info");
      const intakeHistory = common_vendor.index.getStorageSync("intake_history") || [];
      const trainingHistory = common_vendor.index.getStorageSync("training_history") || [];
      if (!(userInfo == null ? void 0 : userInfo.openid))
        return;
      if (intakeHistory.length === 0 && trainingHistory.length === 0)
        return;
      const lastUpdateDate = common_vendor.index.getStorageSync("last_data_date");
      const now = /* @__PURE__ */ new Date();
      const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
      if (lastUpdateDate && lastUpdateDate !== today) {
        const totalIntakeKcal = intakeHistory.reduce((s, item) => s + (Number(item.kcal) || 0), 0);
        const workoutBurn = trainingHistory.reduce((s, item) => s + (Number(item.kcal) || 0), 0);
        const tdee = userInfo.tdee || 2e3;
        const nutriSummary = intakeHistory.reduce((acc, item) => {
          var _a, _b, _c;
          acc.carbs += Number((_a = item.nutrients) == null ? void 0 : _a.carbs) || 0;
          acc.protein += Number((_b = item.nutrients) == null ? void 0 : _b.protein) || 0;
          acc.fat += Number((_c = item.nutrients) == null ? void 0 : _c.fat) || 0;
          return acc;
        }, { carbs: 0, protein: 0, fat: 0 });
        const payload = {
          openid: userInfo.openid,
          date: lastUpdateDate,
          // 存入记录发生的日期
          metrics: userInfo.metrics,
          summary: {
            total_intake: totalIntakeKcal,
            total_burn: tdee + workoutBurn,
            net_status: totalIntakeKcal - (tdee + workoutBurn),
            nutrients_total: {
              carbs: Math.round(nutriSummary.carbs),
              protein: Math.round(nutriSummary.protein),
              fat: Math.round(nutriSummary.fat)
            }
          },
          details: {
            food_items: intakeHistory,
            workout_items: trainingHistory
          }
        };
        try {
          const res = await common_vendor.tr.callFunction({
            name: "sync-daily-data",
            data: payload
          });
          if (res.result.code === 200) {
            common_vendor.index.setStorageSync("intake_history", []);
            common_vendor.index.setStorageSync("training_history", []);
            common_vendor.index.setStorageSync("today_burn_total", 0);
            common_vendor.index.setStorageSync("last_data_date", today);
            common_vendor.index.__f__("log", "at App.vue:77", "昨日数据归档同步成功:", lastUpdateDate);
          }
        } catch (e) {
          common_vendor.index.__f__("error", "at App.vue:80", "上传云端失败:", e);
        }
      } else if (!lastUpdateDate) {
        common_vendor.index.setStorageSync("last_data_date", today);
      }
    }
  }
};
function createApp() {
  const app = common_vendor.createSSRApp(_sfc_main);
  return {
    app
  };
}
createApp().app.mount("#app");
exports.createApp = createApp;
//# sourceMappingURL=../.sourcemap/mp-weixin/app.js.map
