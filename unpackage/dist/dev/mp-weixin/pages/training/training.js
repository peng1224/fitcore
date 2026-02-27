"use strict";
const common_vendor = require("../../common/vendor.js");
const _sfc_main = {
  __name: "training",
  setup(__props) {
    const exercises = common_vendor.ref([]);
    const loading = common_vendor.ref(false);
    const uploading = common_vendor.ref(false);
    const searchQuery = common_vendor.ref("");
    const trainingHistory = common_vendor.ref([]);
    const showModal = common_vendor.ref(false);
    const showCustomModal = common_vendor.ref(false);
    const activeEx = common_vendor.ref(null);
    const editingIndex = common_vendor.ref(null);
    const editingCustomId = common_vendor.ref(null);
    const pressingId = common_vendor.ref(null);
    const isTrainingExpanded = common_vendor.ref(false);
    const trainingContainerHeight = common_vendor.computed(() => {
      const count = trainingHistory.value.length;
      if (count === 0)
        return "0rpx";
      const ITEM_H = 130;
      if (count <= 3)
        return `${count * ITEM_H}rpx`;
      return isTrainingExpanded.value ? `${count * ITEM_H}rpx` : `${3 * ITEM_H}rpx`;
    });
    const intensities = {
      low: { label: "轻松", mult: 0.8 },
      mid: { label: "一般", mult: 1 },
      high: { label: "高强度", mult: 1.3 }
    };
    const duration = common_vendor.ref(30);
    const intensity = common_vendor.ref("mid");
    const strengthSets = common_vendor.ref([{ weight: "", reps: "" }]);
    const customForm = common_vendor.reactive({
      name: "",
      icon: "🔥",
      type: "strength",
      category: "",
      met: 6
    });
    common_vendor.onMounted(() => {
      loadLocalHistory();
      fetchExercises();
    });
    const fetchExercises = async () => {
      loading.value = true;
      const userInfo = common_vendor.index.getStorageSync("user_info") || {};
      try {
        const res = await common_vendor.tr.callFunction({
          name: "getExercises",
          data: { keyword: searchQuery.value, openid: userInfo.openid || "" }
        });
        if (res.result.code === 200)
          exercises.value = res.result.data;
      } catch (e) {
        common_vendor.index.__f__("error", "at pages/training/training.vue:312", "获取动作库失败:", e);
      } finally {
        loading.value = false;
      }
    };
    let searchTimer = null;
    const onSearchInput = () => {
      if (searchTimer)
        clearTimeout(searchTimer);
      searchTimer = setTimeout(() => fetchExercises(), 500);
    };
    const onTouchStart = (id) => {
      pressingId.value = id;
    };
    const onTouchEnd = () => {
      pressingId.value = null;
    };
    const handleLibraryLongPress = (ex) => {
      if (!ex.isCustom)
        return;
      common_vendor.index.vibrateShort();
      pressingId.value = null;
      common_vendor.index.showActionSheet({
        itemList: ["编辑动作资料", "删除该动作"],
        itemColor: "#000000",
        success: (res) => {
          if (res.tapIndex === 0) {
            openEditCustomModal(ex);
          } else if (res.tapIndex === 1) {
            handleDeleteCustomExercise(ex);
          }
        }
      });
    };
    const openEditCustomModal = (ex) => {
      editingCustomId.value = ex._id;
      customForm.name = ex.name;
      customForm.icon = ex.icon;
      customForm.type = ex.type;
      customForm.category = ex.category;
      customForm.met = ex.met || 6;
      showCustomModal.value = true;
    };
    const openCustomModal = () => {
      editingCustomId.value = null;
      customForm.name = "";
      customForm.icon = "🏋️";
      customForm.type = "strength";
      customForm.category = "";
      customForm.met = 6;
      showCustomModal.value = true;
    };
    const closeCustomModal = () => {
      showCustomModal.value = false;
      editingCustomId.value = null;
    };
    const submitCustomExercise = async () => {
      if (!customForm.name || !customForm.category) {
        return common_vendor.index.showToast({ title: "请填写完整信息", icon: "none" });
      }
      const userInfo = common_vendor.index.getStorageSync("user_info");
      uploading.value = true;
      try {
        const res = await common_vendor.tr.callFunction({
          name: "manage-Custom-Exercise",
          data: {
            action: editingCustomId.value ? "update" : "add",
            exerciseId: editingCustomId.value,
            exerciseData: { ...customForm, met: Number(customForm.met) },
            openid: userInfo.openid
          }
        });
        if (res.result.code === 200) {
          common_vendor.index.showToast({ title: "保存成功", icon: "success" });
          closeCustomModal();
          fetchExercises();
        }
      } catch (e) {
        common_vendor.index.showToast({ title: "提交失败", icon: "none" });
      } finally {
        uploading.value = false;
      }
    };
    const handleDeleteCustomExercise = (ex) => {
      common_vendor.index.showModal({
        title: "删除动作",
        content: `确定要永久删除“${ex.name}”吗？历史日志不会受到影响。`,
        confirmColor: "#ff3b30",
        success: async (res) => {
          if (res.confirm) {
            const userInfo = common_vendor.index.getStorageSync("user_info");
            try {
              common_vendor.index.showLoading({ title: "处理中" });
              const result = await common_vendor.tr.callFunction({
                name: "manage-Custom-Exercise",
                data: {
                  action: "delete",
                  exerciseId: ex._id,
                  openid: userInfo.openid
                }
              });
              if (result.result.code === 200) {
                common_vendor.index.showToast({ title: "已删除" });
                fetchExercises();
              }
            } catch (e) {
              common_vendor.index.showToast({ title: "删除失败", icon: "none" });
            } finally {
              common_vendor.index.hideLoading();
            }
          }
        }
      });
    };
    const calculatedBurn = common_vendor.computed(() => {
      var _a, _b;
      if (!activeEx.value)
        return 0;
      const weight = Number((_a = common_vendor.index.getStorageSync("user_metrics")) == null ? void 0 : _a.weight) || 70;
      if (activeEx.value.type === "cardio") {
        const mult = ((_b = intensities[intensity.value]) == null ? void 0 : _b.mult) || 1;
        return Math.round((activeEx.value.met || 5) * weight * (duration.value / 60) * mult);
      }
      return 0;
    });
    const loadLocalHistory = () => {
      trainingHistory.value = common_vendor.index.getStorageSync("training_history") || [];
    };
    const openTrainModal = (ex) => {
      editingIndex.value = null;
      activeEx.value = ex;
      duration.value = 30;
      intensity.value = "mid";
      strengthSets.value = [{ weight: "", reps: "" }];
      showModal.value = true;
    };
    const editRecord = (item, index) => {
      editingIndex.value = index;
      const exBase = exercises.value.find((ex) => ex.name === item.name);
      activeEx.value = exBase || { name: item.name, type: item.type, icon: "🔥", met: 5 };
      if (item.type === "strength") {
        strengthSets.value = JSON.parse(JSON.stringify(item.sets));
      } else {
        duration.value = item.duration;
        const key = Object.keys(intensities).find((k) => intensities[k].label === item.intensityLabel);
        intensity.value = key || "mid";
      }
      showModal.value = true;
    };
    const addSet = () => {
      const lastSet = strengthSets.value[strengthSets.value.length - 1];
      strengthSets.value.push({ weight: lastSet.weight, reps: lastSet.reps });
    };
    const removeSet = (idx) => {
      if (strengthSets.value.length > 1)
        strengthSets.value.splice(idx, 1);
    };
    const saveTraining = () => {
      const isStrength = activeEx.value.type === "strength";
      const newRecord = {
        time: editingIndex.value !== null ? trainingHistory.value[editingIndex.value].time : Date.now(),
        name: activeEx.value.name,
        type: activeEx.value.type,
        kcal: calculatedBurn.value,
        // strength 时为 0
        sets: activeEx.value.type === "strength" ? [...strengthSets.value] : [],
        duration: duration.value,
        intensityLabel: isStrength ? "" : intensities[intensity.value].label,
        totalVolume: activeEx.value.type === "strength" ? strengthSets.value.reduce((s, c) => s + Number(c.weight) * Number(c.reps), 0) : 0
      };
      const history = [...trainingHistory.value];
      if (editingIndex.value !== null) {
        history[editingIndex.value] = newRecord;
      } else {
        history.unshift(newRecord);
      }
      common_vendor.index.setStorageSync("training_history", history);
      const totalBurn = history.reduce((sum, item) => sum + item.kcal, 0);
      common_vendor.index.setStorageSync("today_burn_total", totalBurn);
      trainingHistory.value = history;
      common_vendor.index.$emit("workout-updated");
      common_vendor.index.showToast({ title: editingIndex.value !== null ? "修改成功" : "记录成功" });
      closeModal();
    };
    const deleteRecord = (index) => {
      common_vendor.index.showModal({
        title: "删除记录",
        content: "确定移除这次训练吗？",
        success: (res) => {
          if (res.confirm) {
            trainingHistory.value.splice(index, 1);
            common_vendor.index.setStorageSync("training_history", trainingHistory.value);
            const totalBurn = trainingHistory.value.reduce((sum, item) => sum + item.kcal, 0);
            common_vendor.index.setStorageSync("today_burn_total", totalBurn);
            common_vendor.index.$emit("workout-updated");
          }
        }
      });
    };
    const closeModal = () => {
      showModal.value = false;
    };
    return (_ctx, _cache) => {
      var _a, _b, _c, _d, _e, _f;
      return common_vendor.e({
        a: common_vendor.o([($event) => searchQuery.value = $event.detail.value, onSearchInput]),
        b: searchQuery.value,
        c: common_vendor.o(openCustomModal),
        d: trainingHistory.value.length > 0
      }, trainingHistory.value.length > 0 ? {
        e: common_vendor.t(trainingHistory.value.length)
      } : {}, {
        f: trainingHistory.value.length === 0
      }, trainingHistory.value.length === 0 ? {} : common_vendor.e({
        g: common_vendor.f(trainingHistory.value, (item, index, i0) => {
          return common_vendor.e({
            a: item.type === "strength" ? "#ff9500" : "#34c759",
            b: common_vendor.t(item.name),
            c: item.type === "strength"
          }, item.type === "strength" ? {
            d: common_vendor.t(item.sets.length)
          } : {
            e: common_vendor.t(item.duration),
            f: common_vendor.t(item.intensityLabel)
          }, {
            g: item.type === "cardio"
          }, item.type === "cardio" ? {
            h: common_vendor.t(item.kcal)
          } : {}, {
            i: common_vendor.o(($event) => deleteRecord(index), item.time),
            j: item.time,
            k: common_vendor.o(($event) => editRecord(item, index), item.time)
          });
        }),
        h: !isTrainingExpanded.value,
        i: trainingContainerHeight.value,
        j: trainingHistory.value.length > 3
      }, trainingHistory.value.length > 3 ? {
        k: common_vendor.t(isTrainingExpanded.value ? "收起记录" : "展开全部"),
        l: common_vendor.o(($event) => isTrainingExpanded.value = !isTrainingExpanded.value)
      } : {}, {
        m: isTrainingExpanded.value ? 1 : ""
      }), {
        n: loading.value
      }, loading.value ? {} : {
        o: common_vendor.f(exercises.value, (ex, k0, i0) => {
          return common_vendor.e({
            a: common_vendor.t(ex.icon),
            b: common_vendor.t(ex.name),
            c: ex.isCustom
          }, ex.isCustom ? {} : {}, {
            d: common_vendor.t(ex.type === "strength" ? "力量训练" : "有氧运动"),
            e: common_vendor.t(ex.category),
            f: ex._id,
            g: pressingId.value === ex._id ? 1 : "",
            h: common_vendor.o(($event) => onTouchStart(ex._id), ex._id),
            i: common_vendor.o(onTouchEnd, ex._id),
            j: common_vendor.o(onTouchEnd, ex._id),
            k: common_vendor.o(($event) => handleLibraryLongPress(ex), ex._id),
            l: common_vendor.o(($event) => openTrainModal(ex), ex._id)
          });
        })
      }, {
        p: showModal.value
      }, showModal.value ? common_vendor.e({
        q: common_vendor.o(closeModal),
        r: common_vendor.o(closeModal),
        s: common_vendor.t(editingIndex.value !== null ? "修改记录" : "确认记录"),
        t: common_vendor.t((_a = activeEx.value) == null ? void 0 : _a.icon),
        v: common_vendor.t((_b = activeEx.value) == null ? void 0 : _b.name),
        w: ((_c = activeEx.value) == null ? void 0 : _c.type) === "strength"
      }, ((_d = activeEx.value) == null ? void 0 : _d.type) === "strength" ? {
        x: common_vendor.f(strengthSets.value, (set, index, i0) => {
          return {
            a: common_vendor.t(index + 1),
            b: set.weight,
            c: common_vendor.o(($event) => set.weight = $event.detail.value, index),
            d: set.reps,
            e: common_vendor.o(($event) => set.reps = $event.detail.value, index),
            f: common_vendor.o(($event) => removeSet(index), index),
            g: index
          };
        }),
        y: common_vendor.o(addSet)
      } : {
        z: duration.value,
        A: common_vendor.o(($event) => duration.value = $event.detail.value),
        B: common_vendor.f(intensities, (v, k, i0) => {
          return {
            a: common_vendor.t(v.label),
            b: k,
            c: intensity.value === k ? 1 : "",
            d: common_vendor.o(($event) => intensity.value = k, k)
          };
        })
      }, {
        C: ((_e = activeEx.value) == null ? void 0 : _e.type) === "cardio"
      }, ((_f = activeEx.value) == null ? void 0 : _f.type) === "cardio" ? {
        D: common_vendor.t(calculatedBurn.value)
      } : {}, {
        E: common_vendor.o(saveTraining)
      }) : {}, {
        F: showCustomModal.value
      }, showCustomModal.value ? {
        G: common_vendor.o(closeCustomModal),
        H: common_vendor.o(closeCustomModal),
        I: common_vendor.t(editingCustomId.value ? "编辑动作资料" : "添加自定义动作"),
        J: customForm.name,
        K: common_vendor.o(($event) => customForm.name = $event.detail.value),
        L: customForm.icon,
        M: common_vendor.o(($event) => customForm.icon = $event.detail.value),
        N: customForm.type === "strength" ? 1 : "",
        O: common_vendor.o(($event) => customForm.type = "strength"),
        P: customForm.type === "cardio" ? 1 : "",
        Q: common_vendor.o(($event) => customForm.type = "cardio"),
        R: customForm.category,
        S: common_vendor.o(($event) => customForm.category = $event.detail.value),
        T: common_vendor.t(editingCustomId.value ? "保存修改" : "上传到我的库"),
        U: uploading.value,
        V: common_vendor.o(submitCustomExercise)
      } : {});
    };
  }
};
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["__scopeId", "data-v-af305258"]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/pages/training/training.js.map
