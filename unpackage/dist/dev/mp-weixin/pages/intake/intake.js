"use strict";
const common_vendor = require("../../common/vendor.js");
const _sfc_main = {
  __name: "intake",
  setup(__props) {
    const cloudFoods = common_vendor.ref([]);
    const loading = common_vendor.ref(false);
    const searchQuery = common_vendor.ref("");
    const showModal = common_vendor.ref(false);
    const showCustomModal = common_vendor.ref(false);
    const isSubmitting = common_vendor.ref(false);
    const activeFood = common_vendor.ref(null);
    const inputAmount = common_vendor.ref(100);
    const currentUnitType = common_vendor.ref("weight");
    const intakeHistory = common_vendor.ref([]);
    const isHistoryExpanded = common_vendor.ref(false);
    const editingIndex = common_vendor.ref(null);
    const editingCustomId = common_vendor.ref(null);
    const pressingId = common_vendor.ref(null);
    const customForm = common_vendor.ref({
      name: "",
      icon: "🍲",
      kcal: "",
      protein: "",
      carbs: "",
      fat: "",
      giValue: "",
      altUnits: []
    });
    common_vendor.onMounted(() => {
      loadHistory();
      fetchCloudFoods();
    });
    const onTouchStart = (id) => {
      pressingId.value = id;
    };
    const onTouchEnd = () => {
      pressingId.value = null;
    };
    const handleFoodLongPress = (food) => {
      if (!food.is_custom)
        return;
      common_vendor.index.vibrateShort();
      pressingId.value = null;
      common_vendor.index.showActionSheet({
        itemList: ["编辑食物资料", "从我的库中删除"],
        itemColor: "#000000",
        success: (res) => {
          if (res.tapIndex === 0) {
            openEditCustomModal(food);
          } else if (res.tapIndex === 1) {
            handleDeleteCustomFood(food);
          }
        }
      });
    };
    const openEditCustomModal = (food) => {
      editingCustomId.value = food._id;
      customForm.value = {
        name: food.name,
        icon: food.icon || "🍲",
        kcal: food.kcal,
        carbs: food.carbs,
        protein: food.protein,
        fat: food.fat,
        giValue: food.giValue || "",
        altUnits: food.altUnits ? JSON.parse(JSON.stringify(food.altUnits)) : []
      };
      showCustomModal.value = true;
    };
    const openCustomModal = () => {
      editingCustomId.value = null;
      customForm.value = {
        name: "",
        icon: "🍲",
        kcal: "",
        protein: "",
        carbs: "",
        fat: "",
        giValue: "",
        altUnits: []
      };
      showCustomModal.value = true;
    };
    const submitCustomFood = async () => {
      var _a;
      if (!customForm.value.name || !customForm.value.kcal) {
        return common_vendor.index.showToast({ title: "请填写名称和热量", icon: "none" });
      }
      const userInfo = common_vendor.index.getStorageSync("user_info");
      const realOpenid = userInfo ? userInfo.openid : null;
      if (!realOpenid)
        return common_vendor.index.showToast({ title: "请重新登录", icon: "none" });
      isSubmitting.value = true;
      try {
        const res = await common_vendor.tr.callFunction({
          name: "manage-Custom-Food",
          // 建议后端此函数兼容 update，或新增 manage 函数
          data: {
            action: editingCustomId.value ? "update" : "add",
            id: editingCustomId.value,
            ...customForm.value,
            openid: realOpenid
          }
        });
        if (res.result && res.result.code === 0) {
          common_vendor.index.showToast({ title: "保存成功", icon: "success" });
          fetchCloudFoods();
          closeCustomModal();
        } else {
          throw new Error(((_a = res.result) == null ? void 0 : _a.msg) || "操作失败");
        }
      } catch (e) {
        common_vendor.index.showModal({ title: "失败", content: e.message, showCancel: false });
      } finally {
        isSubmitting.value = false;
      }
    };
    const handleDeleteCustomFood = (food) => {
      const userInfo = common_vendor.index.getStorageSync("user_info");
      const realOpenid = userInfo ? userInfo.openid : null;
      common_vendor.index.showModal({
        title: "删除食物",
        content: `确认要永久删除“${food.name}”吗？`,
        confirmColor: "#C62828",
        success: async (res) => {
          if (res.confirm) {
            common_vendor.index.showLoading({ title: "正在处理" });
            try {
              const delRes = await common_vendor.tr.callFunction({
                name: "manage-Custom-Food",
                // 统一使用这个管理函数
                data: {
                  action: "delete",
                  // 明确告诉云函数我们要干嘛
                  id: food._id,
                  openid: realOpenid
                }
              });
              if (delRes.result && delRes.result.code === 0) {
                common_vendor.index.showToast({ title: "已删除" });
                fetchCloudFoods();
              } else {
                common_vendor.index.showToast({ title: delRes.result.msg || "删除失败", icon: "none" });
              }
            } catch (e) {
              common_vendor.index.showToast({ title: "网络错误", icon: "none" });
            } finally {
              common_vendor.index.hideLoading();
            }
          }
        }
      });
    };
    const loadHistory = () => {
      intakeHistory.value = common_vendor.index.getStorageSync("intake_history") || [];
    };
    const fetchCloudFoods = async () => {
      loading.value = true;
      const userInfo = common_vendor.index.getStorageSync("user_info");
      const realOpenid = userInfo ? userInfo.openid : null;
      try {
        const res = await common_vendor.tr.callFunction({
          name: "get-food-library",
          data: { openid: realOpenid, search: searchQuery.value }
        });
        if (res.result && res.result.code === 0) {
          cloudFoods.value = res.result.data.map((item) => ({
            ...item,
            altUnit: item.altUnits && item.altUnits.length > 0 ? item.altUnits[0] : null
          }));
        }
      } catch (e) {
        common_vendor.index.__f__("error", "at pages/intake/intake.vue:447", e);
      } finally {
        loading.value = false;
      }
    };
    const onSearchInput = () => {
      let searchTimer = null;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => fetchCloudFoods(), 400);
    };
    const dynamicContainerHeight = common_vendor.computed(() => {
      const count = intakeHistory.value.length;
      if (count === 0)
        return "0";
      const ITEM_H = 130;
      if (count <= 3)
        return `${count * ITEM_H}rpx`;
      return isHistoryExpanded.value ? `${count * ITEM_H}rpx` : `${ITEM_H * 3}rpx`;
    });
    const selectedUnitLabel = common_vendor.computed(() => {
      var _a, _b;
      return currentUnitType.value === "weight" ? "克" : ((_b = (_a = activeFood.value) == null ? void 0 : _a.altUnit) == null ? void 0 : _b.label) || "个";
    });
    const unitReferenceText = common_vendor.computed(() => {
      var _a;
      if (!activeFood.value)
        return "100g";
      return currentUnitType.value === "weight" ? "100g" : `1${((_a = activeFood.value.altUnit) == null ? void 0 : _a.label) || "单位"}`;
    });
    const currentUnitReference = common_vendor.computed(() => {
      var _a;
      if (!activeFood.value)
        return { kcal: 0, carbs: 0, protein: 0, fat: 0 };
      const isWeight = currentUnitType.value === "weight";
      const ratio = isWeight ? 1 : (((_a = activeFood.value.altUnit) == null ? void 0 : _a.weight) || 0) / 100;
      return {
        kcal: Math.round(activeFood.value.kcal * ratio),
        carbs: (activeFood.value.carbs * ratio || 0).toFixed(1),
        protein: (activeFood.value.protein * ratio || 0).toFixed(1),
        fat: (activeFood.value.fat * ratio || 0).toFixed(1)
      };
    });
    const currentTotalCalc = common_vendor.computed(() => {
      var _a;
      if (!activeFood.value)
        return { kcal: 0, carbs: 0, protein: 0, fat: 0 };
      let weight = Number(inputAmount.value) || 0;
      if (currentUnitType.value === "piece")
        weight = weight * (((_a = activeFood.value.altUnit) == null ? void 0 : _a.weight) || 0);
      const ratio = weight / 100;
      return {
        kcal: Math.round(activeFood.value.kcal * ratio),
        carbs: (activeFood.value.carbs * ratio || 0).toFixed(1),
        protein: (activeFood.value.protein * ratio || 0).toFixed(1),
        fat: (activeFood.value.fat * ratio || 0).toFixed(1)
      };
    });
    const openWeightModal = (food) => {
      editingIndex.value = null;
      activeFood.value = food;
      inputAmount.value = food.altUnit ? 1 : 100;
      currentUnitType.value = food.altUnit ? "piece" : "weight";
      showModal.value = true;
    };
    const editIntakeRecord = (item, index) => {
      editingIndex.value = index;
      const foodBase = cloudFoods.value.find((f) => f.name === item.name);
      activeFood.value = foodBase || {
        ...item,
        kcal: item.kcal / (item.amount / 100) || 0,
        carbs: item.nutrients.carbs,
        protein: item.nutrients.protein,
        fat: item.nutrients.fat
      };
      inputAmount.value = item.amount;
      currentUnitType.value = item.unit === "克" ? "weight" : "piece";
      showModal.value = true;
    };
    const closeModal = () => {
      showModal.value = false;
    };
    const closeCustomModal = () => {
      showCustomModal.value = false;
      editingCustomId.value = null;
    };
    const confirmIntake = () => {
      const calc = currentTotalCalc.value;
      if (!activeFood.value || !inputAmount.value)
        return;
      const history = common_vendor.index.getStorageSync("intake_history") || [];
      const record = {
        time: editingIndex.value !== null ? history[editingIndex.value].time : Date.now(),
        name: activeFood.value.name,
        amount: Number(inputAmount.value),
        unit: selectedUnitLabel.value,
        kcal: Number(calc.kcal),
        nutrients: { carbs: Number(calc.carbs), protein: Number(calc.protein), fat: Number(calc.fat) }
      };
      if (editingIndex.value !== null) {
        history[editingIndex.value] = record;
      } else {
        history.unshift(record);
      }
      common_vendor.index.setStorageSync("intake_history", history);
      intakeHistory.value = history;
      common_vendor.index.$emit("intake-updated");
      common_vendor.index.showToast({ title: editingIndex.value !== null ? "已修改" : "已记录" });
      setTimeout(() => {
        closeModal();
      }, 300);
    };
    const deleteRecord = (index) => {
      common_vendor.index.showModal({
        title: "删除记录",
        content: "要移除这项记录吗？",
        success: (res) => {
          if (res.confirm) {
            intakeHistory.value.splice(index, 1);
            common_vendor.index.setStorageSync("intake_history", intakeHistory.value);
            common_vendor.index.$emit("intake-updated");
          }
        }
      });
    };
    const getGiLevel = (val) => {
      if (!val)
        return { class: "" };
      return val <= 55 ? { class: "gi-low" } : val <= 70 ? { class: "gi-mid" } : { class: "gi-high" };
    };
    return (_ctx, _cache) => {
      var _a, _b, _c;
      return common_vendor.e({
        a: common_vendor.o([($event) => searchQuery.value = $event.detail.value, onSearchInput]),
        b: searchQuery.value,
        c: common_vendor.o(openCustomModal),
        d: intakeHistory.value.length > 0
      }, intakeHistory.value.length > 0 ? {
        e: common_vendor.t(intakeHistory.value.length)
      } : {}, {
        f: intakeHistory.value.length === 0
      }, intakeHistory.value.length === 0 ? {} : common_vendor.e({
        g: common_vendor.f(intakeHistory.value, (item, index, i0) => {
          return {
            a: common_vendor.t(item.name),
            b: common_vendor.t(item.amount),
            c: common_vendor.t(item.unit),
            d: common_vendor.t(item.kcal),
            e: common_vendor.o(($event) => deleteRecord(index), item.time),
            f: item.time,
            g: common_vendor.o(($event) => editIntakeRecord(item, index), item.time)
          };
        }),
        h: !isHistoryExpanded.value,
        i: dynamicContainerHeight.value,
        j: intakeHistory.value.length > 4
      }, intakeHistory.value.length > 4 ? {
        k: common_vendor.t(isHistoryExpanded.value ? "收起记录" : "展开全部"),
        l: common_vendor.o(($event) => isHistoryExpanded.value = !isHistoryExpanded.value)
      } : {}, {
        m: isHistoryExpanded.value ? 1 : ""
      }), {
        n: loading.value
      }, loading.value ? {} : {}, {
        o: common_vendor.f(cloudFoods.value, (food, k0, i0) => {
          return common_vendor.e({
            a: common_vendor.t(food.icon || "🍲"),
            b: common_vendor.t(food.name),
            c: food.is_custom
          }, food.is_custom ? {} : {}, {
            d: common_vendor.t(food.kcal),
            e: common_vendor.t(food.altUnit ? food.altUnit.label : "100g"),
            f: food.giValue
          }, food.giValue ? {
            g: common_vendor.t(food.giValue),
            h: common_vendor.n(getGiLevel(food.giValue).class)
          } : {}, {
            i: food._id || food.id,
            j: pressingId.value === food._id ? 1 : "",
            k: common_vendor.o(($event) => onTouchStart(food._id), food._id || food.id),
            l: common_vendor.o(onTouchEnd, food._id || food.id),
            m: common_vendor.o(onTouchEnd, food._id || food.id),
            n: common_vendor.o(($event) => handleFoodLongPress(food), food._id || food.id),
            o: common_vendor.o(($event) => openWeightModal(food), food._id || food.id)
          });
        }),
        p: !loading.value && cloudFoods.value.length === 0
      }, !loading.value && cloudFoods.value.length === 0 ? {} : {}, {
        q: showModal.value
      }, showModal.value ? common_vendor.e({
        r: common_vendor.o(closeModal),
        s: common_vendor.o(closeModal),
        t: common_vendor.t(editingIndex.value !== null ? "修改摄入记录" : "确认摄入量"),
        v: common_vendor.t((_a = activeFood.value) == null ? void 0 : _a.name),
        w: common_vendor.t(unitReferenceText.value),
        x: common_vendor.t(currentUnitReference.value.kcal),
        y: common_vendor.t(currentUnitReference.value.carbs),
        z: common_vendor.t(currentUnitReference.value.protein),
        A: common_vendor.t(currentUnitReference.value.fat),
        B: (_b = activeFood.value) == null ? void 0 : _b.altUnit
      }, ((_c = activeFood.value) == null ? void 0 : _c.altUnit) ? {
        C: currentUnitType.value === "weight" ? 1 : "",
        D: common_vendor.o(($event) => currentUnitType.value = "weight"),
        E: common_vendor.t(activeFood.value.altUnit.label),
        F: currentUnitType.value === "piece" ? 1 : "",
        G: common_vendor.o(($event) => currentUnitType.value = "piece")
      } : {}, {
        H: inputAmount.value,
        I: common_vendor.o(($event) => inputAmount.value = $event.detail.value),
        J: common_vendor.t(selectedUnitLabel.value),
        K: common_vendor.t(currentTotalCalc.value.kcal),
        L: common_vendor.t(currentTotalCalc.value.carbs),
        M: common_vendor.t(currentTotalCalc.value.protein),
        N: common_vendor.t(currentTotalCalc.value.fat),
        O: common_vendor.t(editingIndex.value !== null ? "保存修改" : "确认记录"),
        P: common_vendor.o(confirmIntake),
        Q: showModal.value ? 1 : ""
      }) : {}, {
        R: showCustomModal.value
      }, showCustomModal.value ? {
        S: common_vendor.o(closeCustomModal),
        T: common_vendor.o(closeCustomModal),
        U: common_vendor.t(editingCustomId.value ? "编辑食物资料" : "自定义食物入库"),
        V: customForm.value.name,
        W: common_vendor.o(($event) => customForm.value.name = $event.detail.value),
        X: customForm.value.icon,
        Y: common_vendor.o(($event) => customForm.value.icon = $event.detail.value),
        Z: customForm.value.giValue,
        aa: common_vendor.o(($event) => customForm.value.giValue = $event.detail.value),
        ab: customForm.value.kcal,
        ac: common_vendor.o(($event) => customForm.value.kcal = $event.detail.value),
        ad: customForm.value.carbs,
        ae: common_vendor.o(($event) => customForm.value.carbs = $event.detail.value),
        af: customForm.value.protein,
        ag: common_vendor.o(($event) => customForm.value.protein = $event.detail.value),
        ah: customForm.value.fat,
        ai: common_vendor.o(($event) => customForm.value.fat = $event.detail.value),
        aj: common_vendor.f(customForm.value.altUnits, (u, i, i0) => {
          return {
            a: u.label,
            b: common_vendor.o(($event) => u.label = $event.detail.value, i),
            c: u.weight,
            d: common_vendor.o(($event) => u.weight = $event.detail.value, i),
            e: common_vendor.o(($event) => customForm.value.altUnits.splice(i, 1), i),
            f: i
          };
        }),
        ak: common_vendor.o(($event) => customForm.value.altUnits.push({
          label: "",
          weight: ""
        })),
        al: common_vendor.t(editingCustomId.value ? "保存修改" : "上传到我的库"),
        am: isSubmitting.value,
        an: common_vendor.o(submitCustomFood),
        ao: showCustomModal.value ? 1 : ""
      } : {});
    };
  }
};
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["__scopeId", "data-v-d96d6276"]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/pages/intake/intake.js.map
