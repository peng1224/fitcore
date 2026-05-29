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
						placeholder="搜索食物 (如: 香蕉, 鸡蛋)" 
					/>
				</view>
				<view class="add-custom-btn" @click="openCustomModal">
					<text class="add-icon">+</text>
				</view>
			</view>
		</view>

		<view class="history-section">
			<view class="section-header">
				<view class="title-left">
					<text class="section-title">今日摄入明细</text>
					<text class="section-subtitle">TODAY'S LOG</text>
				</view>
				<view class="header-right">
					<text class="section-count" v-if="intakeHistory.length > 0">{{ intakeHistory.length }} 项记录</text>
				</view>
			</view>
			
			<view v-if="intakeHistory.length === 0" class="empty-history">
				<view class="empty-icon">🍽️</view>
				<text class="empty-text">暂无记录，开启健康第一餐吧</text>
			</view>
			
			<view v-else class="history-list-wrapper" :class="{ 'is-expanded': isHistoryExpanded }">
				<view class="scroll-container" :style="{ height: dynamicContainerHeight }">
					<scroll-view 
						:scroll-y="!isHistoryExpanded" 
						class="history-scroll-view"
						:show-scrollbar="false"
						:enhanced="true"
					>
						<view 
							class="history-item" 
							v-for="(item, index) in intakeHistory" 
							:key="item.time"
							@click="editIntakeRecord(item, index)"
						>
							<view class="h-left">
								<view class="h-dot"></view>
								<view class="h-content">
									<text class="h-name">{{ item.name }}</text>
									<text class="h-amount">{{ item.amount }}{{ item.unit }}</text>
								</view>
							</view>
							<view class="h-right">
								<view class="h-kcal-box">
									<text class="h-kcal">+{{ item.kcal }}</text>
									<text class="h-u">kcal</text>
								</view>
								<view class="delete-btn" @click.stop="deleteRecord(index)">
									<text class="del-icon">✕</text>
								</view>
							</view>
						</view>
					</scroll-view>
				</view>
				
				<view 
					v-if="intakeHistory.length > 4" 
					class="expand-toggle" 
					@click="isHistoryExpanded = !isHistoryExpanded"
				>
					<text class="toggle-text">{{ isHistoryExpanded ? '收起记录' : '展开全部' }}</text>
				</view>
			</view>
		</view>

		<view class="library-section">
			<view class="section-header">
				<view class="title-left">
					<text class="section-title">食物库</text>
					<text class="section-subtitle">FOOD LIBRARY</text>
				</view>
			</view>
			<scroll-view scroll-y="true" class="library-scroll-container">
				<view 
					class="food-card" 
					v-for="food in cloudFoods" 
					:key="food._id || food.id"
					@click="openWeightModal(food)"
				>
					<view class="food-main">
						<text class="food-emoji">{{ food.icon || '🍲' }}</text>
						<view class="food-info">
							<view class="food-name-row">
								<text class="food-name">{{ food.name }}</text>
								<text v-if="food.is_custom" class="custom-badge">我的</text>
							</view>
							<text class="food-data">{{ food.kcal }} kcal / {{ food.altUnit ? food.altUnit.label : '100g' }}</text>
						</view>
					</view>
					<view class="gi-tag" v-if="food.giValue" :class="getGiLevel(food.giValue).class">GI {{ food.giValue }}</view>
				</view>
				<view v-if="cloudFoods.length === 0" style="text-align:center; padding:40px; color:#ccc; font-size:12px;">未找到相关食物</view>
			</scroll-view>
		</view>

		<view class="modal-root" v-if="showModal">
			<view class="modal-mask" @click="closeModal"></view>
			<view class="weight-modal" :class="{ 'modal-show': showModal }">
				<view class="modal-top-bar">
					<view class="modal-close-btn" @click="closeModal">
						<text class="close-icon">✕</text>
					</view>
					<text class="m-title">{{ editingIndex !== null ? '修改摄入记录' : '确认摄入量' }}</text>
					<view class="placeholder-side">
						<view 
							v-if="activeFood?.is_custom" 
							class="delete-custom-trigger" 
							@click="handleDeleteCustomFood"
						>
							<text class="trash-icon">🗑️</text>
						</view>
					</view> 
				</view>

				<scroll-view scroll-y class="modal-scroll-body">
					<view class="modal-body-content">
						<view class="modal-header">
							<text class="m-food-name">{{ activeFood?.name }}</text>
							<view class="unit-hint">
								<text class="hint-dot"></text>
								<text class="hint-text">下方数值参考：每 {{ unitReferenceText }}</text>
							</view>
							<view class="nutrition-guide">
								<view class="n-item"><text class="n-v">{{ currentUnitReference.kcal }}</text><text class="n-l">热量</text></view>
								<view class="n-item"><text class="n-v">{{ currentUnitReference.carbs }}g</text><text class="n-l">碳水</text></view>
								<view class="n-item"><text class="n-v">{{ currentUnitReference.protein }}g</text><text class="n-l">蛋白质</text></view>
								<view class="n-item"><text class="n-v">{{ currentUnitReference.fat }}g</text><text class="n-l">脂肪</text></view>
							</view>
						</view>
						
						<view class="unit-selector-wrapper">
							<view class="unit-selector" v-if="activeFood?.altUnit">
								<view class="unit-tab" :class="{ active: currentUnitType === 'weight' }" @click="currentUnitType = 'weight'">克 (g)</view>
								<view class="unit-tab" :class="{ active: currentUnitType === 'piece' }" @click="currentUnitType = 'piece'">{{ activeFood.altUnit.label }}</view>
							</view>
						</view>
						
						<view class="input-area">
							<view class="input-box-wrapper">
								<input type="number" v-model="inputAmount" class="weight-input" focus />
								<text class="m-unit">{{ selectedUnitLabel }}</text>
							</view>
						</view>
						
						<view class="calc-preview-card">
							<view class="preview-title">本次预计摄入</view>
							<view class="main-kcal">
								<text class="kcal-val">{{ currentTotalCalc.kcal }}</text>
								<text class="kcal-unit">kcal</text>
							</view>
							<view class="nutrients-grid">
								<view class="nutri-p-item">
									<view class="dot carbs"></view>
									<text class="n-p-l">碳水</text>
									<text class="n-p-v">{{ currentTotalCalc.carbs }}g</text>
								</view>
								<view class="nutri-p-item">
									<view class="dot protein"></view>
									<text class="n-p-l">蛋白质</text>
									<text class="n-p-v">{{ currentTotalCalc.protein }}g</text>
								</view>
								<view class="nutri-p-item">
									<view class="dot fat"></view>
									<text class="n-p-l">脂肪</text>
									<text class="n-p-v">{{ currentTotalCalc.fat }}g</text>
								</view>
							</view>
						</view>

						<button class="confirm-btn" @click="confirmIntake">{{ editingIndex !== null ? '保存修改' : '确认记录' }}</button>
					</view>
				</scroll-view>
			</view>
		</view>

		<view class="modal-root" v-if="showCustomModal">
			<view class="modal-mask" @click="closeCustomModal"></view>
			<view class="custom-modal" :class="{ 'modal-show': showCustomModal }">
				<view class="modal-top-bar">
					<view class="modal-close-btn" @click="closeCustomModal">
						<text class="">✕</text>
					</view>
					<text class="m-title">自定义食物入库</text>
					<view class="placeholder-side"></view>
				</view>

				<scroll-view scroll-y class="modal-scroll-body">
					<view class="modal-body-content custom-form">
						<view class="form-item">
							<text class="label">食物名称 <text class="required">*</text></text>
							<input v-model="customForm.name" class="f-input" placeholder="输入名称 (如: 妈妈做的红烧肉)" />
						</view>
						
						<view class="form-row">
							<view class="form-item flex-2">
								<text class="label">图标 (Emoji)</text>
								<input v-model="customForm.icon" class="f-input" placeholder="🍲" />
							</view>
							<view class="form-item flex-1 ml-2">
								<text class="label">GI 值</text>
								<input type="number" v-model="customForm.giValue" class="f-input" placeholder="不填则无" />
							</view>
						</view>

						<view class="form-item">
							<text class="label">热量 (kcal/100g) <text class="required">*</text></text>
							<input type="number" v-model="customForm.kcal" class="f-input" placeholder="0" />
						</view>
						
						<view class="nutrition-grid-form">
							<view class="form-item">
								<text class="label">碳水 (g)</text>
								<input type="digit" v-model="customForm.carbs" class="f-input" placeholder="0" />
							</view>
							<view class="form-item mx-2">
								<text class="label">蛋白质 (g)</text>
								<input type="digit" v-model="customForm.protein" class="f-input" placeholder="0" />
							</view>
							<view class="form-item">
								<text class="label">脂肪 (g)</text>
								<input type="digit" v-model="customForm.fat" class="f-input" placeholder="0" />
							</view>
						</view>
						
						<view class="unit-add-section">
							<text class="label">换算单位 (如: 1碗 = 200g)</text>
							<view class="unit-row" v-for="(u, i) in customForm.altUnits" :key="i">
								<input v-model="u.label" class="mini-input flex-2" placeholder="单位(碗/个)" />
								<input v-model="u.weight" type="number" class="mini-input flex-1" placeholder="克重" />
								<text class="del-unit" @click="customForm.altUnits.splice(i, 1)">✕</text>
							</view>
							<view class="add-unit-trigger" @click="customForm.altUnits.push({label:'', weight:''})">
								<text>+ 添加单位换算</text>
							</view>
						</view>

						<button class="submit-btn" :loading="isSubmitting" @click="submitCustomFood">上传到我的库</button>
					</view>
				</scroll-view>
			</view>
		</view>
	</view>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';

/**
 * ------------------------------------------------
 * 1. 响应式状态声明 (State)
 * ------------------------------------------------
 */
const cloudFoods = ref([]);         // 云端获取的食物列表（系统食物 + 用户自定义食物）
const searchQuery = ref('');        // 搜索框绑定的文本内容内容内容内容
const showModal = ref(false);       // 控制“记录摄入量”弹窗的显示/隐藏
const showCustomModal = ref(false); // 控制“添加自定义食物”弹窗的显示/隐藏
const isSubmitting = ref(false);    // 云函数提交状态锁定（防止重复点击提交）

const activeFood = ref(null);       // 当前选中的食物对象（用于记录或删除）
const inputAmount = ref(100);       // 弹窗中用户输入的数值（克数或个数）
const currentUnitType = ref('weight'); // 当前计价单位类型：'weight'(克) 或 'piece'(个/件)
const intakeHistory = ref([]);      // 本地缓存的今日饮食记录列表
const isHistoryExpanded = ref(false); // 今日明细列表是否处于展开全部状态
// 新增：正在编辑的记录索引
const editingIndex = ref(null);

// 自定义食物表单的初始结构
const customForm = ref({
	name: '', icon: '', kcal: '', protein: '', carbs: '', fat: '', giValue: '', altUnits: []
});

/**
 * ------------------------------------------------
 * 2. 生命周期钩子 (Life Cycle)
 * ------------------------------------------------
 */
onMounted(() => { 
	loadHistory();     // 页面加载时：从本地缓存读取今日饮食记录
	fetchCloudFoods(); // 页面加载时：从云端拉取食物库
});

/**
 * ------------------------------------------------
 * 3. 核心业务逻辑函数 (Functions)
 * ------------------------------------------------
 */

// [事件] 从本地缓存同步饮食记录到内存
const loadHistory = () => { intakeHistory.value = uni.getStorageSync('intake_history') || []; };

// [事件] 核心：从云端拉取食物数据
const fetchCloudFoods = async () => {
    // 获取缓存中的真实用户信息（用于判定哪些是该用户的自定义食物）
    const userInfo = uni.getStorageSync('user_info');
    const realOpenid = userInfo ? userInfo.openid : null;

    try {
        const res = await uniCloud.callFunction({
            name: 'get-food-library', // 调用云函数：获取库
            data: {
                openid: realOpenid,    // 传入 OpenID 用于比对身份
                search: searchQuery.value // 传入搜索关键词
            }
        });
        
        if (res.result && res.result.code === 0) {
            cloudFoods.value = res.result.data.map(item => ({
                ...item,
                // 初始化处理：如果该食物有换算单位，默认取第一个作为辅助单位显示
                altUnit: (item.altUnits && item.altUnits.length > 0) ? item.altUnits[0] : null
            }));
        }
    } catch (e) {
        console.error('获取云端列表失败:', e);
    }
};

// [事件] 搜索输入监听（防抖处理：避免每输入一个字符都请求服务器）
let searchTimer = null;
const onSearchInput = () => {
	if (searchTimer) clearTimeout(searchTimer);
	searchTimer = setTimeout(() => {
		fetchCloudFoods(); // 停顿400ms后执行搜索请求
	}, 400);
};

// [计算属性] 根据记录条数动态计算“今日明细”容器的高度（实现伸缩动画）
const dynamicContainerHeight = computed(() => {
	const count = intakeHistory.value.length;
	if (count === 0) return '0';
	const ITEM_H = 130; // 每条记录高度 130rpx
	if (count <= 3) return `${count * ITEM_H}rpx`;
	return isHistoryExpanded.value ? `${count * ITEM_H}rpx` : `${ITEM_H * 3}rpx`;
});

// [计算属性] 获取当前显示的单位名称（克/个/碗等）
const selectedUnitLabel = computed(() => currentUnitType.value === 'weight' ? '克' : (activeFood.value?.altUnit?.label || '个'));

// [计算属性] 格式化显示参考文本（如：每 100g / 每 1个）
const unitReferenceText = computed(() => {
	if (!activeFood.value) return '100g';
	return currentUnitType.value === 'weight' ? '100g' : `1${activeFood.value.altUnit?.label || '单位'}`;
});

// [计算属性] 自动换算当前单位下的基础营养数据（用于参考）
const currentUnitReference = computed(() => {
	if (!activeFood.value) return { kcal: 0, carbs: 0, protein: 0, fat: 0 };
	const isWeight = currentUnitType.value === 'weight';
	const ratio = isWeight ? 1 : (activeFood.value.altUnit?.weight || 0) / 100;
	return { 
		kcal: Math.round(activeFood.value.kcal * ratio), 
		carbs: (activeFood.value.carbs * ratio || 0).toFixed(1), 
		protein: (activeFood.value.protein * ratio || 0).toFixed(1), 
		fat: (activeFood.value.fat * ratio || 0).toFixed(1) 
	};
});

// [计算属性] 核心计算：根据用户实时输入的重量/数量，计算本次摄入的总热量和三大营养素
const currentTotalCalc = computed(() => {
	if (!activeFood.value) return { kcal: 0, carbs: 0, protein: 0, fat: 0 };
	let weight = Number(inputAmount.value) || 0;
	// 如果是按“个”计算，先乘以单位重量转换为“克”
	if (currentUnitType.value === 'piece') weight = weight * (activeFood.value.altUnit?.weight || 0);
	const ratio = weight / 100;
	return { 
		kcal: Math.round(activeFood.value.kcal * ratio),
		carbs: (activeFood.value.carbs * ratio || 0).toFixed(1),
		protein: (activeFood.value.protein * ratio || 0).toFixed(1),
		fat: (activeFood.value.fat * ratio || 0).toFixed(1)
	};
});

// [交互] 点击食物列表项：打开摄入量记录弹窗
const openWeightModal = (food) => {
	editingIndex.value = null; // 重点：重置为新增模式
	activeFood.value = food;
	inputAmount.value = food.altUnit ? 1 : 100;
	currentUnitType.value = food.altUnit ? 'piece' : 'weight';
	showModal.value = true;
};

// --- 3. 新增：点击历史记录进入修改模式的函数 ---
const editIntakeRecord = (item, index) => {
	editingIndex.value = index; // 记录正在修改哪一项
	
	// 在库里找基础数据，找不到就用历史记录里的数据临时顶替
	const foodBase = cloudFoods.value.find(f => f.name === item.name);
	activeFood.value = foodBase || {
		...item, // 降级处理
		kcal: (item.kcal / (item.amount / 100)) || 0,
		carbs: item.nutrients.carbs,
		protein: item.nutrients.protein,
		fat: item.nutrients.fat
	};

	inputAmount.value = item.amount;
	currentUnitType.value = item.unit === '克' ? 'weight' : 'piece';
	showModal.value = true;
};

// [交互] 点击新增按钮：打开自定义食物表单并重置表单内容
const openCustomModal = () => {
	customForm.value = { name: '', icon: '', kcal: '', protein: '', carbs: '', fat: '', giValue: '', altUnits: [] };
	showCustomModal.value = true;
};

// [交互] 关闭所有弹窗
const closeModal = () => { showModal.value = false; };
const closeCustomModal = () => { showCustomModal.value = false; };

// [交互] 提交本次摄入记录：保存到本地缓存
const confirmIntake = () => {
	const calc = currentTotalCalc.value;
	if (!activeFood.value || !inputAmount.value) return;
	
	const history = uni.getStorageSync('intake_history') || [];
	
	// 构建记录对象（时间戳：修改模式用旧的，新增模式用新的）
	const record = {
		time: editingIndex.value !== null ? history[editingIndex.value].time : Date.now(),
		name: activeFood.value.name,
		amount: Number(inputAmount.value),
		unit: selectedUnitLabel.value,
		kcal: Number(calc.kcal),
		nutrients: { 
			carbs: Number(calc.carbs), 
			protein: Number(calc.protein),
			fat: Number(calc.fat) 
		}
	};
	
	// --- 核心修改：判断是覆盖还是新增 ---
	if (editingIndex.value !== null) {
		history[editingIndex.value] = record; // 覆盖旧记录
	} else {
		history.unshift(record); // 插入新记录
	}
	
	uni.setStorageSync('intake_history', history);
	intakeHistory.value = history;
	uni.$emit('intake-updated'); 
	
	uni.showToast({ title: editingIndex.value !== null ? '已修改' : '已记录' });
	setTimeout(() => { closeModal(); }, 300);
};

// [交互] 核心新增：处理从云端库删除自定义食物
const handleDeleteCustomFood = () => {
	if (!activeFood.value || !activeFood.value._id) return;
	
	// 从本地缓存获取身份标识
	const userInfo = uni.getStorageSync('user_info');
	const realOpenid = userInfo ? userInfo.openid : null;
	
	if (!realOpenid) {
		return uni.showToast({ title: '登录状态异常', icon: 'none' });
	}

	uni.showModal({
		title: '删除食物',
		content: `确认要从食物库中永久删除“${activeFood.value.name}”吗？`,
		confirmColor: '#C62828',
		success: async (res) => {
			if (res.confirm) {
				uni.showLoading({ title: '正在删除...' });
				try {
					const delRes = await uniCloud.callFunction({
						name: 'delete-custom-food',
						data: {
							id: activeFood.value._id, // 数据库记录 ID
							openid: realOpenid       // 传入当前用户的 OpenID 进行比对
						}
					});
					
					if (delRes.result && delRes.result.code === 0) {
						uni.showToast({ title: '已删除', icon: 'success' });
						closeModal();
						fetchCloudFoods(); // 刷新库列表
					} else {
						throw new Error(delRes.result.msg || '删除失败');
					}
				} catch (e) {
					uni.showToast({ title: e.message || '网络异常', icon: 'none' });
				} finally {
					uni.hideLoading();
				}
			}
		}
	});
};

// [交互] 提交自定义食物到云端数据库
const submitCustomFood = async () => {
    // 必填项校验
    if (!customForm.value.name || !customForm.value.kcal) {
        return uni.showToast({ title: '请填写名称和热量', icon: 'none' });
    }
    
    const userInfo = uni.getStorageSync('user_info');
    const realOpenid = userInfo ? userInfo.openid : null;

    if (!realOpenid) {
        return uni.showToast({ title: '登录信息失效，请重新登录', icon: 'none' });
    }

    isSubmitting.value = true;
    try {
        const res = await uniCloud.callFunction({
            name: 'add-custom-food',
            data: {
                ...customForm.value,
                openid: realOpenid // 关键：将当前用户 ID 存入该条记录
            }
        });
        
        if (res.result && res.result.code === 0) {
            uni.showToast({ title: '入库成功', icon: 'success' });
            fetchCloudFoods(); // 刷新食物库
            closeCustomModal();
        } else {
            throw new Error(res.result?.msg || '上传失败');
        }
    } catch (e) {
        uni.showModal({ title: '失败', content: e.message, showCancel: false });
    } finally {
        isSubmitting.value = false;
    }
};

// [交互] 删除今日明细中的单条本地记录
const deleteRecord = (index) => {
	uni.showModal({
		title: '删除记录',
		content: '要移除这项记录吗？',
		success: (res) => {
			if (res.confirm) {
				intakeHistory.value.splice(index, 1);
				uni.setStorageSync('intake_history', intakeHistory.value);
				uni.$emit('intake-updated'); // 更新仪表盘
			}
		}
	});
};

// [工具] 根据 GI 值获取对应的样式类名
const getGiLevel = (val) => {
	if (!val) return { class: '' };
	return val <= 55 ? { class: 'gi-low' } : (val <= 70 ? { class: 'gi-mid' } : { class: 'gi-high' });
};
</script>

<style lang="scss" scoped>
$intake-red: #C62828;
$bg-light: #F2F2F7;
$primary-blue: #007AFF;

.container { padding: 20px; background: #fff; min-height: 100vh; }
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

.section-header { 
	display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 15px;
	.title-left {
		.section-title { font-size: 18px; font-weight: 800; color: #000; display: block; }
		.section-subtitle { font-size: 9px; color: #ccc; font-weight: 700; letter-spacing: 1px; }
	}
	.header-right { .section-count { font-size: 11px; color: #999; font-weight: 600; } }
}

.history-section {
	margin-bottom: 30px;
	.history-list-wrapper {
		background: $bg-light; border-radius: 24rpx; padding: 10rpx 0; 
		.scroll-container { transition: all 0.3s; overflow: hidden; }
		.history-item {
			display: flex; justify-content: space-between; align-items: center;
			padding: 25rpx 30rpx; height: 130rpx; box-sizing: border-box;
			&:active {
			        background: #e5e5ea; // 添加点击时的反馈
			    }
			.h-left {
				display: flex; align-items: center;
				.h-dot { width: 8rpx; height: 32rpx; background: $intake-red; border-radius: 4rpx; margin-right: 20rpx; }
				.h-name { font-size: 15px; font-weight: 700; color: #000; display: block; }
				.h-amount { font-size: 11px; color: #666; }
			}
			.h-right {
				display: flex; align-items: center;
				.h-kcal-box {
					text-align: right; margin-right: 20rpx;
					.h-kcal { font-size: 18px; font-weight: 800; color: $intake-red; }
					.h-u { font-size: 10px; color: #555; margin-left: 4rpx; }
				}
				.delete-btn { color: #111; font-size: 20rpx; padding: 10rpx; }
			}
		}
		.expand-toggle {
			text-align: center; padding: 15rpx 0;
			.toggle-text { font-size: 11px; color: #555; font-weight: 600; }
		}
	}
	.empty-history { 
		padding: 40px 0; background: #fcfcfc; border-radius: 24rpx; border: 1px dashed #eee;
		display: flex; flex-direction: column; align-items: center;
		.empty-icon { font-size: 32px; margin-bottom: 8px; }
		.empty-text { font-size: 13px; color: #bbb; }
	}
}

.library-section { 
	flex: 1; display: flex; flex-direction: column;
	.food-card { 
		background: #f5f5f7; border-radius: 24rpx; padding: 20px; margin-bottom: 12px;
		display: flex; justify-content: space-between; align-items: center;
		.food-main { 
			display: flex; align-items: center; 
			.food-emoji { font-size: 30px; margin-right: 15px; } 
			.food-info { 
				display: flex; flex-direction: column; 
				.food-name-row { display: flex; align-items: center; gap: 6px; }
				.food-name { font-size: 16px; font-weight: 700; color: #000; } 
				.custom-badge { font-size: 9px; background: #E1F5FE; color: #039BE5; padding: 2px 4px; border-radius: 4px; }
				.food-data { font-size: 11px; color: #999; margin-top: 2px; } 
			} 
		} 
		.gi-tag { 
			font-size: 10px; padding: 4px 12px; border-radius: 10px; font-weight: 800; 
			&.gi-low { background: #e8f5e9; color: #2e7d32; } 
			&.gi-mid { background: #fff3e0; color: #ef6c00; } 
			&.gi-high { background: #ffebee; color: #c62828; } 
		} 
	}
}

.modal-root { position: fixed; z-index: 999; top: 0; left: 0; width: 100%; height: 100%; .modal-mask { position: absolute; width: 100%; height: 100%; background: rgba(0,0,0,0.4); backdrop-filter: blur(8px); } }

.weight-modal, .custom-modal {
	position: absolute; bottom: 0; width: 100%; background: #fff; border-radius: 40rpx 40rpx 0 0;
	padding: 30px 24px calc(30px + env(safe-area-inset-bottom)); box-sizing: border-box;
	transform: translateY(100%); transition: transform 0.4s cubic-bezier(0.23, 1, 0.32, 1);
	&.modal-show { transform: translateY(0); }
}

/* 修改 Top Bar 样式，支持右侧删除按钮 */
.modal-top-bar { 
	padding-bottom: 20px; display: flex; justify-content: space-between; align-items: center; 
	.modal-close-btn { width: 40px; font-size: 20px; color: #ccc; } 
	.m-title { color: #999; font-size: 14px; font-weight: 700; } 
	.placeholder-side { 
		width: 40px; display: flex; justify-content: flex-end; 
		.delete-custom-trigger {
			padding: 5px;
			.trash-icon { font-size: 18px; opacity: 0.5; }
			&:active { opacity: 0.8; transform: scale(1.1); }
		}
	} 
}

.modal-scroll-body { max-height: 75vh; }
.calc-preview-card { background: #f5f5f7; padding: 15px; border-radius: 15px; margin: 15px 0; text-align: center; .preview-title { font-size: 12px; color: #999; margin-bottom: 5px; } .main-kcal { .kcal-val { font-size: 28px; font-weight: 900; } .kcal-unit { font-size: 12px; margin-left: 5px; } } .nutrients-grid { display: flex; justify-content: space-around; margin-top: 10px; .nutri-p-item { display: flex; align-items: center; gap: 5px; font-size: 10px; .dot { width: 6px; height: 6px; border-radius: 50%; } .carbs { background: #007aff; } .protein { background: #ff9500; } .fat { background: #ff3b30; } .n-p-v { font-weight: 700; } } } }

.custom-form {
	.required { color: $intake-red; }
	.form-item { margin-bottom: 20px; .label { font-size: 11px; color: #999; font-weight: 700; margin-bottom: 10rpx; display: block; } .f-input { background: #f5f5f7; height: 50px; border-radius: 16rpx; padding: 0 16px; font-weight: 700; } }
	.form-row, .nutrition-grid-form { display: flex; gap: 10rpx; }
	.unit-add-section { margin-top: 15px; padding: 20px; background: #fafafa; border-radius: 20rpx; .unit-row { display: flex; align-items: center; gap: 10rpx; margin-bottom: 10rpx; .mini-input { background: #fff; border: 1px solid #eee; height: 40px; border-radius: 10rpx; padding: 0 15rpx; font-size: 13px; } .del-unit { font-size: 14px; color: #ff3b30; padding: 10rpx; } } .add-unit-trigger { padding: 15rpx 0; color: $primary-blue; font-size: 12px; font-weight: 700; text-align: center; } }
	.submit-btn { background: #000; color: #fff; margin-top: 40px; height: 55px; line-height: 55px; border-radius: 100px; font-weight: 700; }
}

.weight-modal {
	.modal-header { text-align: center; margin-bottom: 30px; .m-food-name { font-size: 26px; font-weight: 800; margin-bottom: 15rpx; display: block; } .nutrition-guide { display: flex; background: #f5f5f7; border-radius: 24rpx; padding: 25rpx; .n-item { flex: 1; .n-v { font-size: 14px; font-weight: 800; display: block; } .n-l { font-size: 9px; color: #999; } } } }
	.unit-hint { display: flex; align-items: center; justify-content: center; gap: 5px; margin-bottom: 15px; .hint-dot { width: 4px; height: 4px; border-radius: 50%; background: #ccc; } .hint-text { font-size: 10px; color: #bbb; } }
	.input-area { text-align: center; margin-bottom: 40rpx; .input-box-wrapper { display: inline-flex; align-items: baseline; border-bottom: 6rpx solid #000; .weight-input { font-size: 55px; font-weight: 900; width: 220rpx; height: 120rpx; color: #000; } .m-unit { font-size: 22px; font-weight: 800; margin-left: 15rpx; } } }
	.confirm-btn { background: #000; color: #fff; border-radius: 100px; height: 55px; line-height: 55px; font-weight: 700; }
}

.unit-selector-wrapper { display: flex; justify-content: center; margin-bottom: 20px; .unit-selector { display: flex; gap: 10px; background: #f5f5f7; padding: 5px; border-radius: 12px; .unit-tab { padding: 8px 20px; border-radius: 10px; font-size: 12px; &.active { background: #fff; box-shadow: 0 2px 8px rgba(0,0,0,0.05); font-weight: 700; } } } }
</style>