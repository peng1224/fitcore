"use strict";
const common_vendor = require("../../common/vendor.js");
const _sfc_main = {
  __name: "profile",
  setup(__props) {
    const showMetricsModal = common_vendor.ref(false);
    const isLoggedIn = common_vendor.ref(false);
    const userInfo = common_vendor.reactive({ _id: "", nickName: "", avatarUrl: "" });
    const metrics = common_vendor.reactive({
      gender: "male",
      age: "",
      // 初始设为空字符串，避免显示数字0
      height: "",
      weight: "",
      activity: 1.2,
      goal: "lose"
    });
    const targets = [
      { text: "减脂", val: "lose" },
      { text: "保持", val: "keep" },
      { text: "增肌", val: "gain" }
    ];
    const activityLevels = [
      { text: "久坐", desc: "办公室工作，极少运动", val: 1.2 },
      { text: "轻度", desc: "每周 1-3 次运动", val: 1.375 },
      { text: "中度", desc: "每周 3-5 次运动", val: 1.55 }
    ];
    const isMetricsComplete = common_vendor.computed(() => metrics.age && metrics.height && metrics.weight);
    common_vendor.onMounted(() => {
      const savedUser = common_vendor.index.getStorageSync("user_info");
      if (savedUser) {
        Object.assign(userInfo, savedUser);
        isLoggedIn.value = true;
      }
      const savedMetrics = common_vendor.index.getStorageSync("user_metrics");
      if (savedMetrics) {
        Object.assign(metrics, savedMetrics);
        if (metrics.age == 0)
          metrics.age = "";
        if (metrics.height == 0)
          metrics.height = "";
        if (metrics.weight == 0)
          metrics.weight = "";
      }
    });
    const calculateTDEE = (m) => {
      const weight = parseFloat(m.weight);
      const height = parseFloat(m.height);
      const age = parseInt(m.age);
      let bmr = 0;
      if (m.gender === "male") {
        bmr = 10 * weight + 6.25 * height - 5 * age + 5;
      } else {
        bmr = 10 * weight + 6.25 * height - 5 * age - 161;
      }
      let tdee = bmr * m.activity;
      if (m.goal === "lose")
        tdee -= 500;
      else if (m.goal === "gain")
        tdee += 300;
      return Math.round(tdee);
    };
    const openMetrics = () => {
      showMetricsModal.value = true;
    };
    const closeModal = () => {
      showMetricsModal.value = false;
    };
    const saveMetrics = () => {
      if (!isMetricsComplete.value) {
        common_vendor.index.showToast({ title: "请填写完整", icon: "none" });
        return;
      }
      const finalKcalTarget = calculateTDEE(metrics);
      const rawMetrics = common_vendor.toRaw(metrics);
      common_vendor.index.setStorageSync("user_metrics", rawMetrics);
      common_vendor.index.setStorageSync("user_tdee", finalKcalTarget);
      if (isLoggedIn.value && userInfo._id) {
        common_vendor.index.showLoading({ title: "同步云端..." });
        common_vendor.tr.callFunction({
          name: "user-center",
          data: {
            action: "updateProfile",
            uid: userInfo._id,
            userInfo: {
              metrics: rawMetrics,
              tdee: finalKcalTarget
            }
          },
          success: () => {
            common_vendor.index.showToast({ title: "同步成功", icon: "success" });
            showMetricsModal.value = false;
            common_vendor.index.$emit("metrics-updated");
          },
          complete: () => common_vendor.index.hideLoading()
        });
      } else {
        common_vendor.index.showToast({ title: "本地保存成功", icon: "success" });
        showMetricsModal.value = false;
        common_vendor.index.$emit("metrics-updated");
      }
    };
    const handleLogin = () => {
      if (isLoggedIn.value)
        return;
      common_vendor.index.showLoading({ title: "连接中..." });
      common_vendor.index.login({
        provider: "weixin",
        success: (loginRes) => {
          common_vendor.tr.callFunction({
            name: "user-center",
            data: {
              action: "upsertUser",
              code: loginRes.code,
              userInfo: { nickName: "新用户", avatarUrl: "" }
            },
            success: (cloudRes) => {
              const { result } = cloudRes;
              if (result && result.success) {
                isLoggedIn.value = true;
                Object.assign(userInfo, result.data);
                common_vendor.index.setStorageSync("user_info", common_vendor.toRaw(userInfo));
                if (result.data.metrics) {
                  Object.assign(metrics, result.data.metrics);
                  common_vendor.index.setStorageSync("user_metrics", common_vendor.toRaw(metrics));
                }
                common_vendor.index.showToast({ title: "登录成功", icon: "success" });
                common_vendor.index.$emit("metrics-updated");
              } else {
                common_vendor.index.showToast({ title: result.msg || "登录失败", icon: "none" });
              }
            },
            fail: () => common_vendor.index.showToast({ title: "网络请求失败", icon: "none" }),
            complete: () => common_vendor.index.hideLoading()
          });
        }
      });
    };
    const confirmLogout = () => {
      common_vendor.index.showModal({
        title: "退出登录",
        content: "退出后将停止云端同步，确定吗？",
        success: (res) => {
          if (res.confirm) {
            isLoggedIn.value = false;
            userInfo._id = "";
            userInfo.nickName = "";
            userInfo.avatarUrl = "";
            common_vendor.index.removeStorageSync("user_info");
            common_vendor.index.showToast({ title: "已退出", icon: "none" });
          }
        }
      });
    };
    return (_ctx, _cache) => {
      return common_vendor.e({
        a: userInfo.avatarUrl
      }, userInfo.avatarUrl ? {
        b: userInfo.avatarUrl
      } : common_vendor.e({
        c: isLoggedIn.value
      }, isLoggedIn.value ? {} : {}), {
        d: common_vendor.t(userInfo.nickName || "点击登录账户"),
        e: common_vendor.t(isLoggedIn.value ? "已连接云端服务" : "未登录"),
        f: isLoggedIn.value ? 1 : "",
        g: common_vendor.o(handleLogin),
        h: !isMetricsComplete.value
      }, !isMetricsComplete.value ? {} : {}, {
        i: common_vendor.o(openMetrics),
        j: common_vendor.f(["数据导出", "关于我们"], (item, k0, i0) => {
          return {
            a: common_vendor.t(item),
            b: item
          };
        }),
        k: isLoggedIn.value
      }, isLoggedIn.value ? {
        l: common_vendor.o(confirmLogout)
      } : {}, {
        m: showMetricsModal.value
      }, showMetricsModal.value ? {
        n: common_vendor.o(closeModal)
      } : {}, {
        o: common_vendor.o(closeModal),
        p: common_vendor.f(targets, (t, k0, i0) => {
          return {
            a: common_vendor.t(t.text),
            b: t.val,
            c: metrics.goal === t.val ? 1 : "",
            d: common_vendor.o(($event) => metrics.goal = t.val, t.val)
          };
        }),
        q: metrics.gender === "male" ? 1 : "",
        r: common_vendor.o(($event) => metrics.gender = "male"),
        s: metrics.gender === "female" ? 1 : "",
        t: common_vendor.o(($event) => metrics.gender = "female"),
        v: metrics.age,
        w: common_vendor.o(($event) => metrics.age = $event.detail.value),
        x: metrics.height,
        y: common_vendor.o(($event) => metrics.height = $event.detail.value),
        z: metrics.weight,
        A: common_vendor.o(($event) => metrics.weight = $event.detail.value),
        B: common_vendor.f(activityLevels, (lv, k0, i0) => {
          return {
            a: common_vendor.t(lv.text),
            b: common_vendor.t(lv.desc),
            c: lv.val,
            d: metrics.activity === lv.val ? 1 : "",
            e: common_vendor.o(($event) => metrics.activity = lv.val, lv.val)
          };
        }),
        C: common_vendor.o(saveMetrics),
        D: showMetricsModal.value ? 1 : ""
      });
    };
  }
};
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["__scopeId", "data-v-dd383ca2"]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/pages/profile/profile.js.map
