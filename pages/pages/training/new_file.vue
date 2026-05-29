<template>
	<view class="container">
		<view class="search-section">
			<view class="search-flex-row">
				<view class="search-input-wrapper">
					<text class="search-icon">🔍</text>
					<input 
						type="text" 
						v-model="searchQuery" 
						@input="onSearchInput"
						placeholder="搜索动作 (如: 卧推, 跑步)" 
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
								<view class="l-kcal-box">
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
					<view class="placeholder-side">
						<view v-if="activeEx?.isCustom" class="delete-custom-trigger" @click="handleDeleteCustomExercise">
							<text class="trash-icon">🗑️</text>
						</view>
					</view>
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
		
						<view class="calc-res">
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
					<text class="m-title">添加自定义动作</text>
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
					<button class="save-btn" :loading="uploading" @click="submitCustomExercise">上传到我的库</button>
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
const loading = ref(false);          // 运动库加载状态
const uploading = ref(false);       // 自定义动作上传状态
const searchQuery = ref('');        // 搜索框内容
const trainingHistory = ref([]);    // 今日训练日志（本地缓存）

const showModal = ref(false);       // 训练记录弹窗开关
const showCustomModal = ref(false); // 自定义动作弹窗开关

const activeEx = ref(null);         // 当前正在操作的动作对象
const editingIndex = ref(null);     // 正在编辑的记录索引（null为新增）

// --- 展开收起逻辑添加 ---
const isTrainingExpanded = ref(false); 

// 计算属性：动态控制容器高度，保持与饮食板块逻辑一致
const trainingContainerHeight = computed(() => {
    const count = trainingHistory.value.length;
    if (count === 0) return '0rpx';
    
    const ITEM_H = 130; // 与 .log-item 的高度保持严格一致
    
    // 如果记录少于或等于3条，高度固定为实际条数高度（不显示展开按钮）
    if (count <= 3) {
        return `${count * ITEM_H}rpx`;
    }
    
    // 如果记录多于3条：
    // 展开状态：返回总高度 (条数 * 单个高度)
    // 收起状态：返回 3 条的高度 (390rpx)
    return isTrainingExpanded.value ? `${count * ITEM_H}rpx` : `${3 * ITEM_H}rpx`;
});

// 有氧强度配置
const intensities = { 
	low: { label: '轻松', mult: 0.8 }, 
	mid: { label: '一般', mult: 1.0 }, 
	high: { label: '高强度', mult: 1.3 } 
};

// 记录表单临时状态
const duration = ref(30);           // 有氧时长
const intensity = ref('mid');       // 有氧强度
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
 * 3. 动作库云端逻辑 (Fetch & Search)
 */

// [核心事件] 从云端获取运动库
const fetchExercises = async () => {
	loading.value = true;
	const userInfo = uni.getStorageSync('user_info') || {};
	const openid = userInfo.openid || '';

	try {
		const res = await uniCloud.callFunction({
			name: 'getExercises', 
			data: { 
				keyword: searchQuery.value,
				openid: openid 
			}
		});
		if (res.result.code === 200) {
			exercises.value = res.result.data;
		}
	} catch (e) {
		console.error('获取动作库失败:', e);
		uni.showToast({ title: '同步动作库失败', icon: 'none' });
	} finally {
		loading.value = false;
	}
};

// [事件] 搜索输入监听
let searchTimer = null;
const onSearchInput = () => {
	clearTimeout(searchTimer);
	searchTimer = setTimeout(() => { 
		fetchExercises(); 
	}, 500);
};

/**
 * 4. 自定义动作上传逻辑
 */
const openCustomModal = () => {
	showCustomModal.value = true;
};

const closeCustomModal = () => {
	showCustomModal.value = false;
	customForm.name = '';
	customForm.icon = '🔥';
	customForm.type = 'strength';
	customForm.category = '';
	customForm.met = 6.0;
};

const submitCustomExercise = async () => {
	if (!customForm.name) return uni.showToast({ title: '请输入动作名称', icon: 'none' });
	if (!customForm.category) return uni.showToast({ title: '请输入分类', icon: 'none' });
	
	const userInfo = uni.getStorageSync('user_info');
	if (!userInfo?.openid) return uni.showToast({ title: '未获取到用户信息', icon: 'none' });

	uploading.value = true;
	try {
		const res = await uniCloud.callFunction({
			name: 'add-Custom-Exercise',
			data: {
				exercise: { ...customForm, met: Number(customForm.met) },
				openid: userInfo.openid
			}
		});
		
		if (res.result.code === 200) {
			uni.showToast({ title: '添加成功', icon: 'success' });
			closeCustomModal();
			fetchExercises();
		}
	} catch (e) {
		uni.showToast({ title: '上传失败', icon: 'none' });
	} finally {
		uploading.value = false;
	}
};

/**
 * 5. 训练记录业务逻辑
 */
const calculatedBurn = computed(() => {
    if (!activeEx.value) return 0;
    const weight = Number(uni.getStorageSync('user_metrics')?.weight) || 70;
    if (activeEx.value.type === 'cardio') {
        const mult = intensities[intensity.value]?.mult || 1.0;
        return Math.round((activeEx.value.met || 5) * weight * (duration.value / 60) * mult);
    }
    return strengthSets.value.length * 15;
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
		kcal: calculatedBurn.value,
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

const handleDeleteCustomExercise = () => {
	if (!activeEx.value?._id) return;
	uni.showModal({
		title: '删除自定义动作',
		content: '确定要永久删除这个动作吗？',
		confirmColor: '#ff3b30',
		success: async (res) => {
			if (res.confirm) {
				const userInfo = uni.getStorageSync('user_info');
				try {
					uni.showLoading({ title: '删除中...' });
					const result = await uniCloud.callFunction({
						name: 'delete-Custom-Exercise',
						data: { exerciseId: activeEx.value._id, openid: userInfo.openid }
					});
					if (result.result.code === 200) {
						uni.showToast({ title: '已删除', icon: 'success' });
						closeModal();
						fetchExercises();
					}
				} catch (e) {
					uni.showToast({ title: '网络错误', icon: 'none' });
				} finally {
					uni.hideLoading();
				}
			}
		}
	});
};
</script>

<style lang="scss" scoped>
/* 基础容器 */
.container { padding: 20px; background: #fff; min-height: 100vh; }

/* 搜索栏样式 */
.search-section { 
	margin-bottom: 25px;
	.search-flex-row { display: flex; align-items: center; gap: 12px; }
	.search-input-wrapper { 
		flex: 1; background: #f5f5f7; border-radius: 20px; display: flex; align-items: center; padding: 12px 18px; 
		input { flex: 1; margin-left: 10px; font-size: 16px; color: #000; } 
		.search-icon { font-size: 16px; opacity: 0.4; }
	}
	.add-custom-btn {
		width: 48px; height: 48px; background: #000; border-radius: 16px; 
		display: flex; align-items: center; justify-content: center;
		.add-icon { color: #fff; font-size: 24px; }
	}
}

/* 列表公共头部 */
.section-header { 
	display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 15px;
	.title-left {
		.section-title { font-size: 18px; font-weight: 800; color: #000; display: block; }
		.section-subtitle { font-size: 9px; color: #ccc; font-weight: 700; letter-spacing: 1px; }
	}
	.header-right { .section-count { font-size: 11px; color: #999; font-weight: 600; } }
}

/* 训练日志板块样式重构 - 对齐饮食窗口 */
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
		.scroll-container { transition: all 0.3s; overflow: hidden; }
		
		.log-item {
			display: flex; justify-content: space-between; align-items: center;
			padding: 25rpx 30rpx; height: 130rpx; box-sizing: border-box;
			&:active { background: #e5e5ea; } // 增加点击反馈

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

/* 运动库卡片 */
.exercise-card {
	background: #f8f8f9; border-radius: 20px; padding: 16px; margin-bottom: 10px;
	display: flex; justify-content: space-between; align-items: center;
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

/* 弹窗通用结构 */
.modal-root { 
    position: fixed; 
    z-index: 999; 
    top: 0; 
    left: 0; 
    width: 100%; 
    height: 100%; 
}

.modal-mask { 
    position: absolute; 
    width: 100%; 
    height: 100%; 
    background: rgba(0,0,0,0.4); 
    backdrop-filter: blur(10px); 
}

/* 弹窗本体容器 */
.train-modal {
    position: absolute; 
    bottom: 0; 
    width: 100%; 
    background: #fff; 
    border-radius: 30px 30px 0 0; 
    
    /* 核心修改点：固定高度 */
    height: 85vh; // 占用屏幕高度的 85%
    display: flex; 
    flex-direction: column; 
    padding: 25px 25px 0 25px; // 底部留给滚动内容
    box-sizing: border-box;
    overflow: hidden; // 隐藏本体溢出，让滚动在 scroll-view 发生
}

/* 头部固定高度 */
.modal-header {
    flex-shrink: 0; // 防止头部被压缩
    display: flex; 
    justify-content: space-between; 
    align-items: center; 
    padding-bottom: 20px;
    
    .m-title { color: #999; font-size: 14px; font-weight: 700; }
    .close-x { font-size: 20px; color: #ccc; }
}

/* 关键：滚动区域 */
.modal-scroll-area { 
    flex: 1;           // 占据剩余所有垂直空间
    height: 0;         // 配合 flex:1 在真机上触发滚动计算
    overflow: hidden; 
}

/* 滚动内部的容器 */
.m-body { 
    /* 确保内容不会贴边，底部留出足够空间给按钮 */
    padding-bottom: 40px; 
}

/* 编辑器内部组件样式 */
.target-ex { text-align: center; margin-bottom: 20px; flex-shrink: 0; .t-icon { font-size: 40px; display: block; } .t-name { font-size: 20px; font-weight: 800; } }

/* 力量训练编辑器样式优化 */
.strength-editor {
	margin-bottom: 20px;

	.set-list {
		display: flex;
		flex-direction: column;

		/* 1. 优化表头：确保列宽与下方行完全一致 */
		.set-header {
			display: flex;
			align-items: center;
			padding: 10px 0;
			margin-bottom: 5px;

			.col {
				flex: 1; // 自动平分空间
				text-align: center;
				font-size: 11px;
				color: #999;
				font-weight: 700;
				
				// 对应左侧序号列的宽度
				&:first-child {
					flex: 0 0 40px; 
				}
				// 对应右侧删除按钮列的宽度
				&:last-child {
					flex: 0 0 40px;
				}
			}
		}

		/* 2. 优化对齐：使用相同的 Flex 分配 */
		.set-row {
			display: flex;
			align-items: center;
			margin-bottom: 12px;
			animation: fadeIn 0.3s ease; // 增加一个简单的入场动画

			.idx {
				flex: 0 0 40px; // 固定宽度，与表头对齐
				text-align: center;
				font-size: 13px;
				font-weight: 700;
				color: #ccc;
			}

			.s-input {
				flex: 1; // 自动平分空间，与表头对齐
				background: #f5f5f7;
				height: 44px; // 稍微加高，方便点击
				border-radius: 12px;
				margin: 0 6px;
				text-align: center;
				font-weight: 700;
				font-size: 16px;
				border: 1px solid transparent;

				&:focus {
					background: #fff;
					border-color: #000;
				}
			}

			.s-del {
				flex: 0 0 40px; // 固定宽度，与表头对齐
				text-align: center;
				color: #ff3b30;
				font-size: 18px;
				opacity: 0.6;
				&:active { opacity: 1; }
			}
		}
	}

	/* 3. “添加一组”按钮样式升级 */
	.add-set-line {
		width: 100%;
		height: 48px;
		line-height: 48px;
		background: #fff;
		color: #333;
		border: 1.5px dashed #ddd; // 虚线边框更有“添加”感
		border-radius: 14px;
		font-size: 14px;
		font-weight: 700;
		margin-top: 10px;
		display: flex;
		align-items: center;
		justify-content: center;
		transition: all 0.2s;
		
		/* 消除uniapp按钮默认边框 */
		&::after { border: none; }

		&:active {
			background: #f0f0f0;
			transform: scale(0.98);
			border-color: #bbb;
		}
	}
}

/* 简单的入场动画 */
@keyframes fadeIn {
	from { opacity: 0; transform: translateY(5px); }
	to { opacity: 1; transform: translateY(0); }
}

/* 1. 基础输入组样式 */
.input-group {
    margin-bottom: 20px;
    flex-shrink: 0;

    .label { 
        font-size: 12px; 
        color: #999; 
        font-weight: 700; 
        margin-bottom: 12px; 
        display: block; 
    }

    /* 普通文本输入框 */
    .form-input { 
        background: #f5f5f7; 
        border-radius: 12px; 
        padding: 0 12px;
        width: 100%; 
        box-sizing: border-box; 
        height: 48px; 
        line-height: 48px; 
        font-size: 15px;
        color: #000;
        vertical-align: middle;
        &::placeholder { color: #bbb; }
    }
}

/* 2. 有氧运动专项编辑器布局 */
.cardio-editor {
    .input-group {
        display: flex;
        flex-direction: column;
        align-items: center; // 强制子元素水平居中
        margin-bottom: 30px;
        
        .label {
            text-align: center;
            width: 100%;
        }
    }
}

/* 3. 时长输入框区域修复（解决遮挡和挤压） */
.duration-input {
    display: flex; 
    align-items: flex-end;   /* 底端对齐，确保大字小字底线一致 */
    justify-content: center; 
    border-bottom: 2px solid #000;
    padding-bottom: 8px;     /* 底部留白，防止下划线吃掉文字 */
    width: fit-content;      /* 根据内容自适应宽度 */
    min-width: 240rpx;
    margin: 0 auto;
    overflow: visible;       /* 核心：允许大字体溢出显示，不裁切 */

    input { 
        font-size: 44px;      /* 调大字号 */
        font-weight: 900; 
        width: 160rpx; 
        text-align: center; 
        height: 56px;         /* 显式高度必须大于字号，防止上下遮挡 */
        line-height: 56px;    /* 锁定行高 */
        background: transparent;
        color: #000;
    }
    
    .unit { 
        font-size: 14px; 
        font-weight: 800; 
        margin-left: 8px; 
        color: #000;
        flex-shrink: 0;       /* 禁止 MIN 被挤压 */
        padding-bottom: 8px;  /* 微调单位的高度，使其对齐数字视觉重心 */
        line-height: 1.2;
    }
}

/* 4. 强度选择器 */
.intensity-picker {
    display: flex; 
    width: 100%;
    background: #f5f5f7; 
    border-radius: 15px; 
    padding: 4px;
    box-sizing: border-box;

    .i-item { 
        flex: 1; 
        text-align: center; 
        padding: 12px 0; 
        font-size: 12px; 
        border-radius: 12px; 
        transition: all 0.2s; 
        color: #666;
        
        &.active { 
            background: #fff; 
            font-weight: 700; 
            color: #000;
            box-shadow: 0 2px 8px rgba(0,0,0,0.05); 
        }
    }
}

.calc-res { background: #f9f9f9; padding: 15px; border-radius: 15px; text-align: center; margin-bottom: 20px; flex-shrink: 0; .num { font-size: 32px; font-weight: 900; color: #34c759; } }
.save-btn { background: #000; color: #fff; border-radius: 50px; font-weight: 700; height: 50px; line-height: 50px; width: 100%; margin-top: 10px; flex-shrink: 0; }

/* 自定义动作弹窗专项修复 */
.custom-add-modal { 
	height: auto; 
	padding-bottom: 30px; 
	/* 关键：如果内容过多允许内部纵向排列不收缩 */
	.m-body { 
		display: flex; 
		flex-direction: column; 
		overflow-y: auto; 
	} 
}
</style>