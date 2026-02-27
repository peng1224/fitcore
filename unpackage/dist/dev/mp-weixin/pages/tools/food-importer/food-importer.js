"use strict";
const common_vendor = require("../../../common/vendor.js");
const _sfc_main = {
  __name: "food-importer",
  setup(__props) {
    const mode = common_vendor.ref("form");
    const loading = common_vendor.ref(false);
    const jsonContent = common_vendor.ref("");
    const form = common_vendor.ref({
      name: "",
      icon: "",
      kcal: "",
      protein: "",
      carbs: "",
      fat: "",
      giValue: 50,
      altUnits: []
    });
    const prepareData = (item) => ({
      name: item.name,
      icon: item.icon || "🍏",
      kcal: parseFloat(item.kcal) || 0,
      protein: parseFloat(item.protein) || 0,
      carbs: parseFloat(item.carbs) || 0,
      fat: parseFloat(item.fat) || 0,
      giValue: parseInt(item.giValue) || 0,
      altUnits: (item.altUnits || []).filter((u) => u.label).map((u) => ({
        label: u.label,
        weight: parseFloat(u.weight) || 0
      })),
      _isSystem: true,
      // 标记为系统全局数据
      create_time: Date.now()
    });
    const handleUpload = async () => {
      if (loading.value)
        return;
      let finalBatch = [];
      if (mode.value === "form") {
        if (!form.value.name)
          return common_vendor.index.showToast({ title: "名字必填", icon: "none" });
        finalBatch.push(prepareData(form.value));
      } else {
        try {
          const arr = JSON.parse(jsonContent.value);
          finalBatch = (Array.isArray(arr) ? arr : [arr]).map(prepareData);
        } catch (e) {
          return common_vendor.index.showModal({ title: "格式错误", content: "请确认JSON数组格式正确" });
        }
      }
      loading.value = true;
      try {
        const res = await common_vendor.tr.callFunction({
          name: "add-food",
          data: finalBatch
        });
        if (res.result.id || res.result.ids && res.result.ids.length > 0) {
          common_vendor.index.showToast({ title: `成功入库${finalBatch.length}条` });
          if (mode.value === "form") {
            form.value = { name: "", icon: "", kcal: "", protein: "", carbs: "", fat: "", giValue: 50, altUnits: [] };
          } else {
            jsonContent.value = "";
          }
        } else {
          throw new Error("云函数未返回正确结果");
        }
      } catch (err) {
        common_vendor.index.__f__("error", "at pages/tools/food-importer/food-importer.vue:123", "上传失败：", err);
        common_vendor.index.showModal({
          title: "上传失败",
          content: "请检查云函数是否部署成功：" + err.message,
          showCancel: false
        });
      } finally {
        loading.value = false;
      }
    };
    return (_ctx, _cache) => {
      return common_vendor.e({
        a: common_vendor.n(mode.value === "form" ? "active" : ""),
        b: common_vendor.o(($event) => mode.value = "form"),
        c: common_vendor.n(mode.value === "json" ? "active" : ""),
        d: common_vendor.o(($event) => mode.value = "json"),
        e: mode.value === "form"
      }, mode.value === "form" ? {
        f: form.value.name,
        g: common_vendor.o(($event) => form.value.name = $event.detail.value),
        h: form.value.icon,
        i: common_vendor.o(($event) => form.value.icon = $event.detail.value),
        j: form.value.kcal,
        k: common_vendor.o(($event) => form.value.kcal = $event.detail.value),
        l: form.value.protein,
        m: common_vendor.o(($event) => form.value.protein = $event.detail.value),
        n: form.value.carbs,
        o: common_vendor.o(($event) => form.value.carbs = $event.detail.value),
        p: form.value.fat,
        q: common_vendor.o(($event) => form.value.fat = $event.detail.value),
        r: form.value.giValue,
        s: common_vendor.o(($event) => form.value.giValue = $event.detail.value),
        t: common_vendor.f(form.value.altUnits, (unit, index, i0) => {
          return {
            a: unit.label,
            b: common_vendor.o(($event) => unit.label = $event.detail.value, index),
            c: unit.weight,
            d: common_vendor.o(($event) => unit.weight = $event.detail.value, index),
            e: common_vendor.o(($event) => form.value.altUnits.splice(index, 1), index),
            f: index
          };
        }),
        v: common_vendor.o(($event) => form.value.altUnits.push({
          label: "",
          weight: ""
        }))
      } : {
        w: jsonContent.value,
        x: common_vendor.o(($event) => jsonContent.value = $event.detail.value)
      }, {
        y: common_vendor.t(mode.value === "form" ? "上传单条到云数据库" : "批量解析并同步"),
        z: loading.value,
        A: common_vendor.o(handleUpload)
      });
    };
  }
};
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["__scopeId", "data-v-802f36ef"]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../../.sourcemap/mp-weixin/pages/tools/food-importer/food-importer.js.map
