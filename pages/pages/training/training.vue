<template>
	<view class="container">
		<view class="search-section">
			<view class="search-flex-row">
				<view class="search-input-wrapper">
					<text class="search-icon">🔍</text>
					<input 
						class="search-input"
						type="text" 
						v-model="searchQuery" 
						@input="onSearchInput"
						placeholder="搜索动作名称或部位 (如: 胸, 卧推)" 
					/>
				</view>
				<view class="add-custom-btn" @click="openCustomModal">
					<text class="add-icon">+</text>
				</view>
			</view>
		</view>

		<view class="log-section">
			<view class="section-header">
				<view class="title-left">
					<text class="section-title">今日训练日志</text>
					<text class="section-subtitle">WORKOUT LOG</text>
				</view>
				<view class="header-right">
					<text class="section-count" v-if="trainingHistory.length > 0">{{ trainingHistory.length }} 项运动</text>
				</view>
			</view>

			<view v-if="trainingHistory.length === 0" class="empty-log">
				<view class="empty-icon">🔥</view>
				<text class="empty-text">汗水是最好的解药，开始训练吧</text>
			</view>

			<view v-else class="history-list-wrapper" :class="{ 'is-expanded': isTrainingExpanded }">
				<view class="scroll-container" :style="{ height: trainingContainerHeight }">
					<scroll-view 
						:scroll-y="!isTrainingExpanded" 
						class="history-scroll-view"
						:show-scrollbar="false"
						:enhanced="true"
					>
						<view 
							class="log-item" 
							v-for="(item, index) in trainingHistory" 
							:key="item.time" 
							@click="editRecord(item, index)"
						>
							<view class="l-left">
								<view class="l-dot" :style="{ background: item.type === 'strength' ? '#ff9500' : '#34c759' }"></view>
								<view class="l-content">
									<text class="l-name">{{ item.name }}</text>
									<text class="l-detail" v-if="item.type === 'strength'">
										共完成 {{ item.sets.length }} 组训练
									</text>
									<text class="l-detail" v-else>
										{{ item.duration }} 分钟 | {{ item.intensityLabel }}
									</text>
								</view>
							</view>
							<view class="l-right">
								<view class="l-kcal-box" v-if="item.type === 'cardio'">
									<text class="l-kcal">-{{ item.kcal }}</text>
									<text class="l-u">kcal</text>
								</view>
								<view class="delete-btn" @click.stop="deleteRecord(index)">
									<text class="del-icon">✕</text>
								</view>
							</view>
						</view>
					</scroll-view>
				</view>
				
				<view 
					v-if="trainingHistory.length > 3" 
					class="expand-toggle" 
					@click="isTrainingExpanded = !isTrainingExpanded"
				>
					<text class="toggle-text">{{ isTrainingExpanded ? '收起记录' : '展开全部' }}</text>
				</view>
			</view>
		</view>

		<view class="library-section">
			<view class="section-header">
				<view class="title-left">
					<text class="section-title">运动库</text>
					<text class="section-subtitle">EXERCISE LIBRARY</text>
				</view>
			</view>
			
			<view v-if="loading" style="padding: 20px; text-align: center; color: #999; font-size: 14px;">获取动作库中...</view>
			
			<scroll-view scroll-y="true" class="library-scroll" v-else>
				<view 
					class="exercise-card" 
					v-for="ex in exercises" 
					:key="ex._id"
					:class="{ 'is-pressing': pressingId === ex._id }"
					@touchstart="onTouchStart(ex._id)"
					@touchend="onTouchEnd"
					@touchcancel="onTouchEnd"
					@longpress="handleLibraryLongPress(ex)"
					@click="openTrainModal(ex)"
				>
					<view class="ex-info">
						<text class="ex-icon">{{ ex.icon }}</text>
						<view class="ex-text-box">
							<view class="ex-name-row">
								<text class="ex-name">{{ ex.name }}</text>
								<text v-if="ex.isCustom" class="custom-tag">我的</text>
							</view>
							<view class="ex-meta-box">
								<text class="ex-meta-tag">{{ ex.type === 'strength' ? '力量训练' : '有氧运动' }}</text>
								<text class="ex-meta-tag">{{ ex.category }}</text>
							</view>
						</view>
					</view>
					<text class="arrow">＋</text>
				</view>
			</scroll-view>
		</view>

		<view class="modal-root" v-if="showModal">
			<view class="modal-mask" @click="closeModal"></view>
			
			<view class="train-modal">
				<view class="modal-header">
					<view class="modal-close-btn" @click="closeModal">
						<text class="close-x">✕</text>
					</view>
					<text class="m-title">{{ editingIndex !== null ? '修改记录' : '确认记录' }}</text>
					<view class="placeholder-side"></view>
				</view>
				
				<scroll-view 
					scroll-y="true" 
					class="modal-scroll-area" 
					:enhanced="true" 
					:show-scrollbar="false"
				>
					<view class="m-body">
						<view class="target-ex">
							<text class="t-icon">{{ activeEx?.icon }}</text>
							<text class="t-name">{{ activeEx?.name }}</text>
						</view>
		
						<view v-if="activeEx?.type === 'strength'" class="strength-editor">
							<view class="set-list">
								<view class="set-header">
									<text class="col">组</text><text class="col">重量(kg)</text><text class="col">次数</text><text class="col"></text>
								</view>
								<view class="set-row" v-for="(set, index) in strengthSets" :key="index">
									<text class="idx">{{ index + 1 }}</text>
									<input class="s-input" type="digit" v-model="set.weight" placeholder="0" />
									<input class="s-input" type="number" v-model="set.reps" placeholder="0" />
									<text class="s-del" @click="removeSet(index)">✕</text>
								</view>
							</view>
							<button class="add-set-line" @click="addSet">+ 添加一组</button>
						</view>
		
						<view v-else class="cardio-editor">
							<view class="input-group">
								<text class="label">时长 (分钟)</text>
								<view class="duration-input">
									<input type="number" v-model="duration" />
									<text class="unit">MIN</text>
								</view>
							</view>
							<view class="input-group">
								<text class="label">强度</text>
								<view class="intensity-picker">
									<view v-for="(v, k) in intensities" :key="k" 
										class="i-item" :class="{ active: intensity === k }"
										@click="intensity = k">{{ v.label }}</view>
								</view>
							</view>
						</view>
		
						<view class="calc-res" v-if="activeEx?.type === 'cardio'">
							<text class="res-label">预计消耗</text>
							<view class="res-val">
								<text class="num">{{ calculatedBurn }}</text>
								<text class="unit">KCAL</text>
							</view>
						</view>
		
						<button class="save-btn" @click="saveTraining">确认记录</button>
						
						<view style="height: 80px;"></view>
					</view>
				</scroll-view>
			</view>
		</view>

		<view class="modal-root" v-if="showCustomModal">
			<view class="modal-mask" @click="closeCustomModal"></view>
			<view class="train-modal custom-add-modal">
				<view class="modal-header">
					<view class="modal-close-btn" @click="closeCustomModal">
						<text class="close-x">✕</text>
					</view>
					<text class="m-title">{{ editingCustomId ? '编辑动作资料' : '添加自定义动作' }}</text>
					<view class="placeholder-side"></view>
				</view>
				<view class="m-body">
					<view class="input-group">
						<text class="label">动作名称</text>
						<input class="form-input" v-model="customForm.name" placeholder="例如: 哑铃飞鸟" />
					</view>
					<view class="input-group">
						<text class="label">图标 (表情包)</text>
						<input class="form-input" v-model="customForm.icon" placeholder="例如: 🏋️" />
					</view>
					<view class="input-group">
						<text class="label">类型</text>
						<view class="intensity-picker">
							<view class="i-item" :class="{ active: customForm.type === 'strength' }" @click="customForm.type = 'strength'">力量训练</view>
							<view class="i-item" :class="{ active: customForm.type === 'cardio' }" @click="customForm.type = 'cardio'">有氧运动</view>
						</view>
					</view>
					<view class="input-group">
						<text class="label">部位/分类</text>
						<input class="form-input" v-model="customForm.category" placeholder="例如: 胸部 / 全身" />
					</view>
					<button class="save-btn" :loading="uploading" @click="submitCustomExercise">
						{{ editingCustomId ? '保存修改' : '上传到我的库' }}
					</button>
				</view>
			</view>
		</view>
	</view>
</template>

<script setup>
import { ref, computed, onMounted, reactive } from 'vue';

/**
 * 1. 响应式变量与状态定义
 */
const exercises = ref([]);          // 合并后的运动库（官方 + 自定义）
const loading = ref(false);         // 运动库加载状态
const uploading = ref(false);       // 自定义动作上传状态
const searchQuery = ref('');        // 搜索框内容
const trainingHistory = ref([]);    // 今日训练日志（本地缓存）

const showModal = ref(false);       // 训练记录弹窗开关
const showCustomModal = ref(false); // 自定义动作弹窗开关

const activeEx = ref(null);         // 当前正在操作的动作对象
const editingIndex = ref(null);     // 正在编辑的记录索引（null为新增）
const editingCustomId = ref(null);   // 正在编辑的自定义动作数据库ID（null为新增）
const pressingId = ref(null);        // 当前长按中的卡片ID，用于UI反馈

// --- 展开收起逻辑 ---
const isTrainingExpanded = ref(false); 

// 计算属性：动态控制容器高度，保持与饮食板块逻辑一致
const trainingContainerHeight = computed(() => {
    const count = trainingHistory.value.length;
    if (count === 0) return '0rpx';
    const ITEM_H = 130; 
    if (count <= 3) return `${count * ITEM_H}rpx`;
    return isTrainingExpanded.value ? `${count * ITEM_H}rpx` : `${3 * ITEM_H}rpx`;
});

// 有氧强度配置
const intensities = { 
	low: { label: '轻松', mult: 0.8 }, 
	mid: { label: '一般', mult: 1.0 }, 
	high: { label: '高强度', mult: 1.3 } 
};

// 记录表单临时状态
const duration = ref(30);            // 有氧时长
const intensity = ref('mid');        // 有氧强度
const strengthSets = ref([{ weight: '', reps: '' }]); // 力量组数

// 自定义动作表单对象
const customForm = reactive({
	name: '',
	icon: '🔥',
	type: 'strength',
	category: '',
	met: 6.0
});

/**
 * 2. 生命周期与初始化
 */
onMounted(() => { 
	loadLocalHistory(); // 加载本地缓存的历史记录
	fetchExercises();   // 从云端拉取动作库
});

/**
 * 3. 动作库云端逻辑
 */
const fetchExercises = async () => {
	loading.value = true;
	const userInfo = uni.getStorageSync('user_info') || {};
	try {
		const res = await uniCloud.callFunction({
			name: 'getExercises', 
			data: { keyword: searchQuery.value, openid: userInfo.openid || '' }
		});
		if (res.result.code === 200) exercises.value = res.result.data;
	} catch (e) {
		console.error('获取动作库失败:', e);
	} finally {
		loading.value = false;
	}
};

let searchTimer = null;

const onSearchInput = () => {
	if (searchTimer) clearTimeout(searchTimer);
	searchTimer = setTimeout(() => fetchExercises(), 500);
};

/**
 * 4. 自定义动作管理 (长按/编辑/删除/提交)
 */

// [UI反馈] 触摸开始
const onTouchStart = (id) => { pressingId.value = id; };
// [UI反馈] 触摸结束
const onTouchEnd = () => { pressingId.value = null; };

// [核心交互] 长按库动作
const handleLibraryLongPress = (ex) => {
	if (!ex.isCustom) return; // 官方动作不可管理
	
	uni.vibrateShort(); // 触感反馈
	pressingId.value = null; // 触发长按后立即恢复UI状态，准备弹出菜单

	uni.showActionSheet({
		itemList: ['编辑动作资料', '删除该动作'],
		itemColor: '#000000',
		success: (res) => {
			if (res.tapIndex === 0) {
				openEditCustomModal(ex);
			} else if (res.tapIndex === 1) {
				handleDeleteCustomExercise(ex);
			}
		}
	});
};

// [逻辑] 打开编辑弹窗并回显数据
const openEditCustomModal = (ex) => {
	editingCustomId.value = ex._id;
	customForm.name = ex.name;
	customForm.icon = ex.icon;
	customForm.type = ex.type;
	customForm.category = ex.category;
	customForm.met = ex.met || 6.0;
	showCustomModal.value = true;
};

// [逻辑] 重置并打开新增弹窗
const openCustomModal = () => {
	editingCustomId.value = null;
	customForm.name = '';
	customForm.icon = '🏋️';
	customForm.type = 'strength';
	customForm.category = '';
	customForm.met = 6.0;
	showCustomModal.value = true;
};

const closeCustomModal = () => {
	showCustomModal.value = false;
	editingCustomId.value = null;
};

// [逻辑] 统一提交（新增+修改）
const submitCustomExercise = async () => {
	if (!customForm.name || !customForm.category) {
		return uni.showToast({ title: '请填写完整信息', icon: 'none' });
	}
	
	const userInfo = uni.getStorageSync('user_info');
	uploading.value = true;
	
	try {
		// 统一调用 manage-Custom-Exercise 云函数
		const res = await uniCloud.callFunction({
			name: 'manage-Custom-Exercise',
			data: {
				action: editingCustomId.value ? 'update' : 'add',
				exerciseId: editingCustomId.value,
				exerciseData: { ...customForm, met: Number(customForm.met) },
				openid: userInfo.openid
			}
		});
		
		if (res.result.code === 200) {
			uni.showToast({ title: '保存成功', icon: 'success' });
			closeCustomModal();
			fetchExercises();
		}
	} catch (e) {
		uni.showToast({ title: '提交失败', icon: 'none' });
	} finally {
		uploading.value = false;
	}
};

// [逻辑] 删除自定义动作
const handleDeleteCustomExercise = (ex) => {
	uni.showModal({
		title: '删除动作',
		content: `确定要永久删除“${ex.name}”吗？历史日志不会受到影响。`,
		confirmColor: '#ff3b30',
		success: async (res) => {
			if (res.confirm) {
				const userInfo = uni.getStorageSync('user_info');
				try {
					uni.showLoading({ title: '处理中' });
					const result = await uniCloud.callFunction({
						name: 'manage-Custom-Exercise',
						data: { 
							action: 'delete', 
							exerciseId: ex._id, 
							openid: userInfo.openid 
						}
					});
					if (result.result.code === 200) {
						uni.showToast({ title: '已删除' });
						fetchExercises();
					}
				} catch (e) {
					uni.showToast({ title: '删除失败', icon: 'none' });
				} finally {
					uni.hideLoading();
				}
			}
		}
	});
};

/**
 * 5. 训练记录业务逻辑
 */
const calculatedBurn = computed(() => {
    if (!activeEx.value) return 0;
    const weight = Number(uni.getStorageSync('user_metrics')?.weight) || 70;
    
    // 只有有氧运动才计算热量
    if (activeEx.value.type === 'cardio') {
        const mult = intensities[intensity.value]?.mult || 1.0;
        return Math.round((activeEx.value.met || 5) * weight * (duration.value / 60) * mult);
    }
    
    // 力量训练不计算热量
    return 0;
});

const loadLocalHistory = () => { 
	trainingHistory.value = uni.getStorageSync('training_history') || []; 
};

const openTrainModal = (ex) => { 
	editingIndex.value = null; 
	activeEx.value = ex; 
	duration.value = 30;
	intensity.value = 'mid';
	strengthSets.value = [{ weight: '', reps: '' }];
	showModal.value = true; 
};

const editRecord = (item, index) => {
	editingIndex.value = index;
	const exBase = exercises.value.find(ex => ex.name === item.name);
	activeEx.value = exBase || { name: item.name, type: item.type, icon: '🔥', met: 5.0 };
	
	if (item.type === 'strength') {
		strengthSets.value = JSON.parse(JSON.stringify(item.sets)); 
	} else {
		duration.value = item.duration;
		const key = Object.keys(intensities).find(k => intensities[k].label === item.intensityLabel);
		intensity.value = key || 'mid';
	}
	showModal.value = true;
};

const addSet = () => { 
	const lastSet = strengthSets.value[strengthSets.value.length - 1];
	strengthSets.value.push({ weight: lastSet.weight, reps: lastSet.reps }); 
};

const removeSet = (idx) => { 
	if (strengthSets.value.length > 1) strengthSets.value.splice(idx, 1); 
};

const saveTraining = () => {
	const isStrength = activeEx.value.type === 'strength';
	const newRecord = {
		time: editingIndex.value !== null ? trainingHistory.value[editingIndex.value].time : Date.now(),
		name: activeEx.value.name,
		type: activeEx.value.type,
		kcal: calculatedBurn.value, // strength 时为 0
		sets: activeEx.value.type === 'strength' ? [...strengthSets.value] : [],
		duration: duration.value,
		intensityLabel: isStrength ? '' : intensities[intensity.value].label,
		totalVolume: activeEx.value.type === 'strength' ? 
			strengthSets.value.reduce((s, c) => s + (Number(c.weight) * Number(c.reps)), 0) : 0
	};

	const history = [...trainingHistory.value];
	if (editingIndex.value !== null) {
		history[editingIndex.value] = newRecord;
	} else {
		history.unshift(newRecord);
	}
	
	uni.setStorageSync('training_history', history);
	const totalBurn = history.reduce((sum, item) => sum + item.kcal, 0);
	uni.setStorageSync('today_burn_total', totalBurn);
	
	trainingHistory.value = history;
	uni.$emit('workout-updated');
	uni.showToast({ title: editingIndex.value !== null ? '修改成功' : '记录成功' });
	closeModal();
};

const deleteRecord = (index) => {
	uni.showModal({ 
		title: '删除记录', 
		content: '确定移除这次训练吗？', 
		success: (res) => {
			if (res.confirm) {
				trainingHistory.value.splice(index, 1);
				uni.setStorageSync('training_history', trainingHistory.value);
				const totalBurn = trainingHistory.value.reduce((sum, item) => sum + item.kcal, 0);
				uni.setStorageSync('today_burn_total', totalBurn);
				uni.$emit('workout-updated');
			}
		}
	});
};

const closeModal = () => { showModal.value = false; };
</script>

<style lang="scss" scoped>
.container { padding: 20px; background: #fff; min-height: 100vh; }

.search-section { 
	margin-bottom: 25px;
	.search-flex-row { display: flex; align-items: center; gap: 12px; }
	.search-input-wrapper { 
		flex: 1; background: #f5f5f7; border-radius: 20px; display: flex; align-items: center; padding: 12px 18px; 
		.search-input { flex: 1; margin-left: 10px; font-size: 16px; color: #000; } 
		.search-icon { font-size: 16px; opacity: 0.4; }
	}
	.add-custom-btn {
		width: 48px; height: 48px; background: #000; border-radius: 16px; 
		display: flex; align-items: center; justify-content: center;
		.add-icon { color: #fff; font-size: 24px; }
	}
}

.section-header { 
	display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 15px;
	.title-left {
		.section-title { font-size: 18px; font-weight: 800; color: #000; display: block; }
		.section-subtitle { font-size: 9px; color: #ccc; font-weight: 700; letter-spacing: 1px; }
	}
	.header-right { .section-count { font-size: 11px; color: #999; font-weight: 600; } }
}

.log-section {
	margin-bottom: 30px;
	.empty-log {
		padding: 40px 0; background: #fcfcfc; border-radius: 24rpx; border: 1px dashed #eee;
		display: flex; flex-direction: column; align-items: center;
		.empty-icon { font-size: 32px; margin-bottom: 8px; }
		.empty-text { font-size: 13px; color: #bbb; }
	}
    
	.history-list-wrapper {
		background: #F2F2F7; border-radius: 24rpx; padding: 10rpx 0;
		.scroll-container { transition: all 0.3s cubic-bezier(0.25, 1, 0.5, 1); overflow: hidden; }
		
		.log-item {
			display: flex; justify-content: space-between; align-items: center;
			padding: 25rpx 30rpx; height: 130rpx; box-sizing: border-box;
			&:active { background: #e5e5ea; }

			.l-left {
				display: flex; align-items: center;
				.l-dot { width: 8rpx; height: 32rpx; border-radius: 4rpx; margin-right: 20rpx; }
				.l-name { font-size: 15px; font-weight: 700; color: #000; }
				.l-detail { font-size: 11px; color: #666; display: block; }
			}
			.l-right {
				display: flex; align-items: center;
				.l-kcal-box {
					text-align: right; margin-right: 20rpx;
					.l-kcal { font-size: 18px; font-weight: 800; color: #34c759; }
					.l-u { font-size: 10px; color: #555; margin-left: 4rpx; }
				}
				.delete-btn { color: #444; font-size: 20rpx; padding: 10rpx; }
			}
		}
		
		.expand-toggle {
			text-align: center; padding: 15rpx 0;
			.toggle-text { font-size: 11px; color: #555; font-weight: 600; }
		}
	}
}

.exercise-card {
	background: #f8f8f9; border-radius: 20px; padding: 16px; margin-bottom: 10px;
	display: flex; justify-content: space-between; align-items: center;
	transition: all 0.2s cubic-bezier(0.25, 1, 0.5, 1); // 增加回弹感过渡

	&.is-pressing {
		transform: scale(0.96); // 按压时的缩放反馈
		background: #efeff0;
	}

	.ex-info { 
		display: flex; align-items: center; 
		.ex-icon { font-size: 24px; margin-right: 12px; }
		.ex-text-box { 
			display: flex; flex-direction: column; 
			.ex-name-row { display: flex; align-items: center; }
			.custom-tag {
				font-size: 10px; background: #E1F5FE; color: #039BE5; 
				padding: 2px 6px; border-radius: 4px; margin-left: 8px; font-weight: 400;
			}
		}
	}
	.ex-name { font-size: 16px; font-weight: 700; color: #000; }
	.ex-meta-box { 
		display: flex; flex-direction: column; margin-top: 2px;
		.ex-meta-tag { font-size: 11px; color: #999; line-height: 1.4; }
	}
	.arrow { color: #000; font-weight: 800; font-size: 18px; }
}

.modal-root { position: fixed; z-index: 999; top: 0; left: 0; width: 100%; height: 100%; }
.modal-mask { position: absolute; width: 100%; height: 100%; background: rgba(0,0,0,0.4); backdrop-filter: blur(10px); }

.train-modal {
    position: absolute; bottom: 0; width: 100%; background: #fff; border-radius: 30px 30px 0 0; 
    height: 85vh; display: flex; flex-direction: column; padding: 25px 25px 0 25px; box-sizing: border-box; overflow: hidden; 
}

.modal-header {
    flex-shrink: 0; display: flex; justify-content: space-between; align-items: center; padding-bottom: 20px;
    .m-title { color: #999; font-size: 14px; font-weight: 700; }
    .close-x { font-size: 20px; color: #ccc; }
}

.modal-scroll-area { flex: 1; height: 0; overflow: hidden; }
.m-body { padding-bottom: 40px; }
.target-ex { text-align: center; margin-bottom: 20px; flex-shrink: 0; .t-icon { font-size: 40px; display: block; } .t-name { font-size: 20px; font-weight: 800; } }

.strength-editor {
	margin-bottom: 20px;
	.set-list {
		display: flex; flex-direction: column;
		.set-header {
			display: flex; align-items: center; padding: 10px 0; margin-bottom: 5px;
			.col {
				flex: 1; text-align: center; font-size: 11px; color: #999; font-weight: 700;
				&:first-child { flex: 0 0 40px; }
				&:last-child { flex: 0 0 40px; }
			}
		}
		.set-row {
			display: flex; align-items: center; margin-bottom: 12px; animation: fadeIn 0.3s ease;
			.idx { flex: 0 0 40px; text-align: center; font-size: 13px; font-weight: 700; color: #ccc; }
			.s-input {
				flex: 1; background: #f5f5f7; height: 44px; border-radius: 12px; margin: 0 6px;
				text-align: center; font-weight: 700; font-size: 16px; border: 1px solid transparent;
				&:focus { background: #fff; border-color: #000; }
			}
			.s-del { flex: 0 0 40px; text-align: center; color: #ff3b30; font-size: 18px; opacity: 0.6; }
		}
	}
	.add-set-line {
		width: 100%; height: 48px; line-height: 48px; background: #fff; color: #333;
		border: 1.5px dashed #ddd; border-radius: 14px; font-size: 14px; font-weight: 700;
		margin-top: 10px; display: flex; align-items: center; justify-content: center;
		&::after { border: none; }
		&:active { background: #f0f0f0; transform: scale(0.98); }
	}
}

@keyframes fadeIn {
	from { opacity: 0; transform: translateY(5px); }
	to { opacity: 1; transform: translateY(0); }
}

.input-group {
    margin-bottom: 20px; flex-shrink: 0;
    .label { font-size: 12px; color: #999; font-weight: 700; margin-bottom: 12px; display: block; }
    .form-input { 
        background: #f5f5f7; border-radius: 12px; padding: 0 12px; width: 100%; 
        box-sizing: border-box; height: 48px; line-height: 48px; font-size: 15px; color: #000;
    }
}

.cardio-editor {
    .input-group { display: flex; flex-direction: column; align-items: center; margin-bottom: 30px; }
}

.duration-input {
    display: flex; align-items: flex-end; justify-content: center; border-bottom: 2px solid #000;
    padding-bottom: 8px; width: fit-content; min-width: 240rpx; margin: 0 auto;
    input { font-size: 44px; font-weight: 900; width: 160rpx; text-align: center; height: 56px; color: #000; }
    .unit { font-size: 14px; font-weight: 800; margin-left: 8px; color: #000; padding-bottom: 8px; }
}

.intensity-picker {
    display: flex; width: 100%; background: #f5f5f7; border-radius: 15px; padding: 4px; box-sizing: border-box;
    .i-item { 
        flex: 1; text-align: center; padding: 12px 0; font-size: 12px; border-radius: 12px; color: #666;
        &.active { background: #fff; font-weight: 700; color: #000; box-shadow: 0 2px 8px rgba(0,0,0,0.05); }
    }
}

.calc-res { background: #f9f9f9; padding: 15px; border-radius: 15px; text-align: center; margin-bottom: 20px; .num { font-size: 32px; font-weight: 900; color: #34c759; } }
.save-btn { background: #000; color: #fff; border-radius: 50px; font-weight: 700; height: 50px; line-height: 50px; width: 100%; }

.custom-add-modal { height: auto; padding-bottom: 30px; }
</style>