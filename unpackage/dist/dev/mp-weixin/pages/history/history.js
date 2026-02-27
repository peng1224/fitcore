"use strict";
const common_vendor = require("../../common/vendor.js");
const _sfc_main = {
  __name: "history",
  setup(__props) {
    const historyList = common_vendor.ref([]);
    const isLoading = common_vendor.ref(false);
    const fetchHistory = async () => {
      var _a;
      const userInfo = common_vendor.index.getStorageSync("user_info");
      const openid = userInfo == null ? void 0 : userInfo.openid;
      common_vendor.index.__f__("log", "at pages/history/history.vue:106", "【前端】准备获取历史数据，当前 OpenID:", openid);
      if (!openid) {
        common_vendor.index.__f__("error", "at pages/history/history.vue:109", "【前端】错误：未获取到 OpenID，请检查登录状态");
        return;
      }
      isLoading.value = true;
      try {
        const res = await common_vendor.tr.callFunction({
          name: "get-history-list",
          data: { openid }
        });
        common_vendor.index.__f__("log", "at pages/history/history.vue:120", "【前端】云函数返回原始结果:", res);
        if (res.result && res.result.code === 200) {
          historyList.value = res.result.data;
          common_vendor.index.__f__("log", "at pages/history/history.vue:124", "【前端】成功赋值 historyList，长度:", historyList.value.length);
        } else {
          common_vendor.index.__f__("warn", "at pages/history/history.vue:126", "【前端】业务逻辑失败，错误信息:", (_a = res.result) == null ? void 0 : _a.msg);
        }
      } catch (e) {
        common_vendor.index.__f__("error", "at pages/history/history.vue:129", "【前端】云函数调用抛出异常:", e);
        common_vendor.index.showToast({ title: "加载历史失败", icon: "none" });
      } finally {
        isLoading.value = false;
      }
    };
    const weeklyStats = common_vendor.computed(() => {
      let intakeSum = 0, burnSum = 0, netTotal = 0;
      const now = /* @__PURE__ */ new Date();
      const dayOfWeek = now.getDay() || 7;
      const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (dayOfWeek - 1));
      monday.setHours(0, 0, 0, 0);
      historyList.value.forEach((day) => {
        const recordDate = new Date(day.date.replace(/-/g, "/")).getTime();
        if (recordDate >= monday.getTime()) {
          intakeSum += Number(day.summary.total_intake || 0);
          burnSum += Number(day.summary.total_burn || 0);
          netTotal += Number(day.summary.net_status || 0);
        }
      });
      return { intakeSum, burnSum, netTotal };
    });
    common_vendor.onMounted(() => {
      fetchHistory();
    });
    const formatNumber = (num) => {
      return num ? num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",") : 0;
    };
    return (_ctx, _cache) => {
      return common_vendor.e({
        a: common_vendor.t(weeklyStats.value.netTotal > 0 ? "+" : ""),
        b: common_vendor.t(formatNumber(weeklyStats.value.netTotal)),
        c: common_vendor.t(formatNumber(weeklyStats.value.intakeSum)),
        d: common_vendor.t(formatNumber(weeklyStats.value.burnSum)),
        e: isLoading.value
      }, isLoading.value ? {} : historyList.value.length === 0 ? {} : {
        g: common_vendor.f(historyList.value, (day, index, i0) => {
          var _a, _b, _c;
          return common_vendor.e({
            a: common_vendor.t(day.date),
            b: common_vendor.t(day.summary.net_status < 0 ? "热量缺口" : "热量盈余"),
            c: common_vendor.t(Math.abs(day.summary.net_status)),
            d: common_vendor.n(day.summary.net_status < 0 ? "deficit" : "surplus"),
            e: common_vendor.t(day.summary.total_intake),
            f: common_vendor.t(day.summary.total_burn),
            g: common_vendor.t(Math.round(((_a = day.summary.nutrients_total) == null ? void 0 : _a.carbs) || 0)),
            h: common_vendor.t(Math.round(((_b = day.summary.nutrients_total) == null ? void 0 : _b.protein) || 0)),
            i: common_vendor.t(Math.round(((_c = day.summary.nutrients_total) == null ? void 0 : _c.fat) || 0)),
            j: day.details.food_items && day.details.food_items.length
          }, day.details.food_items && day.details.food_items.length ? {
            k: common_vendor.f(day.details.food_items, (food, fIdx, i1) => {
              return {
                a: common_vendor.t(food.name),
                b: common_vendor.t(food.amount),
                c: common_vendor.t(food.unit),
                d: common_vendor.t(food.kcal),
                e: common_vendor.t(Math.round(food.nutrients.carbs)),
                f: common_vendor.t(Math.round(food.nutrients.protein)),
                g: common_vendor.t(Math.round(food.nutrients.fat)),
                h: fIdx
              };
            })
          } : {}, {
            l: day.details.workout_items && day.details.workout_items.length
          }, day.details.workout_items && day.details.workout_items.length ? {
            m: common_vendor.f(day.details.workout_items, (workout, wIdx, i1) => {
              return common_vendor.e({
                a: common_vendor.t(workout.name),
                b: common_vendor.t(workout.type === "cardio" ? workout.duration + "分钟" : workout.sets.length + "组"),
                c: common_vendor.t(workout.kcal),
                d: workout.intensityLabel
              }, workout.intensityLabel ? {
                e: common_vendor.t(workout.intensityLabel)
              } : {}, {
                f: wIdx
              });
            })
          } : {}, {
            n: index
          });
        })
      }, {
        f: historyList.value.length === 0
      });
    };
  }
};
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["__scopeId", "data-v-b2d018fa"]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/pages/history/history.js.map
