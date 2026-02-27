<template>
	<view class="container">
		<!-- 头部区域 -->
		<view class="header">
			<text class="date-label">{{ currentDate }}</text>
			<text class="title">今日总览</text>
		</view>

		<!-- 核心数据看板 -->
		<view class="dashboard" 
    hover-class="dashboard-active" 
    :hover-start-time="0"    :hover-stay-time="150"   @click="navToHistory">
			<view class="circle-box">
				<text class="remaining-val">{{ formatNumber(remainingKcal) }}</text>
				<text class="remaining-unit">剩余预算 (kcal)</text>
			</view>
			
			<view class="stats-row">
				<view class="stat-item">
					<text class="v">{{ formatNumber(dailyIntakeKcal) }}</text>
					<text class="l">已摄入</text>
				</view>
				<view class="stat-divider"></view>
				<view class="stat-item">
					<text class="v">{{ formatNumber(dailyBurnKcal) }}</text>
					<text class="l">已消耗</text>
				</view>
			</view>

			<!-- 三大营养素进度 -->
			<view class="nutrition-summary">
				<view class="nutri-bar-item">
					<view class="nutri-info">
						<text>碳水</text>
						<text>{{ dailyNutrients.carbs }}g / 250g</text>
					</view>
					<view class="progress-bg">
						<view class="progress-inner carbs" :style="{ width: getPercent(dailyNutrients.carbs, 250) }"></view>
					</view>
				</view>
				<view class="nutri-bar-item">
					<view class="nutri-info">
						<text>蛋白质</text>
						<text>{{ dailyNutrients.protein }}g / 120g</text>
					</view>
					<view class="progress-bg">
						<view class="progress-inner protein" :style="{ width: getPercent(dailyNutrients.protein, 120) }"></view>
					</view>
				</view>
				<view class="nutri-bar-item">
					<view class="nutri-info">
						<text>脂肪</text>
						<text>{{ dailyNutrients.fat }}g / 70g</text>
					</view>
					<view class="progress-bg">
						<view class="progress-inner fat" :style="{ width: getPercent(dailyNutrients.fat, 70) }"></view>
					</view>
				</view>
			</view>
		</view>

		<!-- 操作区 -->
		<view class="action-section">
			<!-- 饮食记录入口 -->
			<view class="card-btn" @click="navTo('intake')">
				<view class="card-info">
					<text class="card-title">记录饮食</text>
					<text class="card-desc">追踪你的每日膳食摄入</text>
				</view>
				<text class="arrow">↗</text>
			</view>
			
			<!-- 训练记录入口 -->
			<view class="card-btn" @click="navTo('training')">
				<view class="card-info">
					<text class="card-title">开始训练</text>
					<text class="card-desc">记录力量训练或有氧运动</text>
				</view>
				<text class="arrow">↗</text>
			</view>
		</view>
	</view>
	
	<view style="padding: 20px; background: #fff5f5; border: 1px dashed #ff3b30; margin: 20px; border-radius: 12px;">
	    <text style="font-size: 12px; color: #ff3b30; font-weight: bold; margin-bottom: 10px; display: block;">开发者调试工具：</text>
	    <button 
	        style="background: #ff3b30; color: #fff; font-size: 14px; border-radius: 8px;" 
	        @click="forceSyncYesterday"
	    >
	        🚀 立即模拟结算并同步至云端
	    </button>
	    <text style="font-size: 10px; color: #999; margin-top: 8px; display: block;">点击后：会将当前本地数据日期标记为“昨天”，并触发 App.vue 的归档逻辑</text>
	</view>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { onShow } from '@dcloudio/uni-app';

const tdee = ref(2000);
const dailyIntakeKcal = ref(0);
const dailyBurnKcal = ref(0);
const dailyNutrients = ref({ carbs: 0, protein: 0, fat: 0 });
const currentDate = ref('');

// 计算剩余热量
const remainingKcal = computed(() => {
	const res = tdee.value - dailyIntakeKcal.value + dailyBurnKcal.value;
	return res;
});

// 计算百分比进度条
const getPercent = (val, target) => {
	const p = (val / target) * 100;
	return (p > 100 ? 100 : p) + '%';
};

// 初始化/刷新数据看板
const initDashboardData = () => {
	try {
		// 1. 获取目标 (TDEE)
		const savedTdee = uni.getStorageSync('user_tdee');
		if (savedTdee) tdee.value = savedTdee;

		// 2. 获取摄入明细
		const history = uni.getStorageSync('intake_history') || [];
		
		// --- 核心修改：同时计算热量和营养素 ---
		const totals = history.reduce((acc, item) => {
			// 累加总热量 (确保 item.kcal 是数字)
			acc.kcal += Number(item.kcal) || 0;
			
			// 累加三大营养素
			acc.carbs += Number(item.nutrients?.carbs) || 0;
			acc.protein += Number(item.nutrients?.protein) || 0;
			acc.fat += Number(item.nutrients?.fat) || 0;
			return acc;
		}, { kcal: 0, carbs: 0, protein: 0, fat: 0 });
		
		// 赋值给看板状态
		dailyIntakeKcal.value = totals.kcal; // 这样自定义食物的热量也会被算进来
		
		dailyNutrients.value = {
			carbs: Math.round(totals.carbs),
			protein: Math.round(totals.protein),
			fat: Math.round(totals.fat)
		};

		// 3. 获取总消耗热量 (兼容 workout 和 training)
		const savedBurn = uni.getStorageSync('today_workout_total') || uni.getStorageSync('today_burn_total');
		dailyBurnKcal.value = savedBurn || 0;
        
	} catch (e) {
		console.error('Data Load Error:', e);
	}
	updateCurrentDate();
};


const updateCurrentDate = () => {
	const now = new Date();
	const days = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
	currentDate.value = `${now.getMonth() + 1}月${now.getDate()}日 ${days[now.getDay()]}`;
};

const formatNumber = (num) => {
	if (num === undefined || num === null) return 0;
	return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
};

const navTo = (page) => {
	// 使用 switchTab 因为这些页面都在 tabBar 中
	uni.switchTab({ url: `/pages/${page}/${page}` });
};

const navToHistory = () => {
    // 强化的触感反馈
    // 在 iOS 上，vibrateShort 本身就是 Taptic Engine 的中等反馈
    uni.vibrateShort({
        // 指定震动样式（仅部分平台支持，如微信小程序）
        type: 'heavy', 
        success: () => console.log('Heavy feedback')
    });

    // 延迟一小会儿跳转，让用户看清缩放动画
    setTimeout(() => {
        uni.navigateTo({
            url: '/pages/history/history'
        });
    }, 100); 
};

// 每次进入页面刷新
onShow(() => {
	initDashboardData();
});

onMounted(() => {
	initDashboardData();
	// 监听跨页面事件更新
	uni.$on('intake-updated', initDashboardData);
	uni.$on('workout-updated', initDashboardData);
	uni.$on('metrics-updated', initDashboardData);
});

onUnmounted(() => {
	uni.$off('intake-updated');
	uni.$off('workout-updated');
	uni.$off('metrics-updated');
});



const forceSyncYesterday = async () => {
    // 1. 构造昨天的日期字符串 (YYYY-MM-DD)
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    // 2. 强制修改本地存储的最后更新日期为“昨天”
    // 这样 App.vue 里的 checkAndUploadYesterday 就会认为有旧数据未结算
    uni.setStorageSync('last_data_date', yesterdayStr);

    uni.showLoading({ title: '正在模拟归档...' });

    // 3. 获取 App 实例并手动调用结算函数
    // 注意：这里的 getApp().checkAndUploadYesterday() 
    // 需要确保你在 App.vue 中把该方法写在了 methods 里
    try {
        const app = getApp();
        if (app && typeof app.checkAndUploadYesterday === 'function') {
            await app.checkAndUploadYesterday();
            
            uni.hideLoading();
            uni.showModal({
                title: '同步尝试完成',
                content: '请前往云数据库 history 表检查是否新增了数据，并刷新 history 页面查看。',
                showCancel: false
            });
        } else {
            throw new Error('未找到 checkAndUploadYesterday 方法');
        }
    } catch (e) {
        uni.hideLoading();
        uni.showToast({ title: '执行失败: ' + e.message, icon: 'none' });
        console.error(e);
    }
};
</script>

<style lang="scss" scoped>
.container { padding: 60px 24px; background: #fff; min-height: 100vh; }

.header { 
	margin-bottom: 30px; 
	.date-label { font-size: 13px; color: #888; font-weight: 600; text-transform: uppercase; } 
	.title { display: block; font-size: 34px; font-weight: 800; margin-top: 4px; color: #000; } 
}

.dashboard {
    background: #000; 
    color: #fff; 
    border-radius: 32px; 
    padding: 40px 24px; 
    margin-bottom: 32px;
    box-shadow: 0 20px 40px rgba(0,0,0,0.15);
    
    /* 1. 性能优化 */
    	will-change: transform, opacity;
    	
    	/* 2. 更加平滑的过渡：缩短时间，去掉过度的回弹，使用标准的 ease-out */
    	transition: transform 0.2s cubic-bezier(0.33, 1, 0.68, 1), opacity 0.2s ease;
    	-webkit-tap-highlight-color: transparent;

    /* 3. 修正后的平级 hover 类 */
    	&.dashboard-active {
    		/* 缩放控制在 0.96，既有压感又显得稳重 */
    		transform: scale(0.96);
    		/* 去掉 brightness，仅使用轻微透明度变化 */
    		opacity: 0.92;
    	}
	
	.circle-box { 
		text-align: center; margin-bottom: 30px; 
		.remaining-val { font-size: 64px; font-weight: 800; display: block; line-height: 1; } 
		.remaining-unit { font-size: 13px; color: #777; margin-top: 12px; font-weight: 600; } 
	}
	
	.stats-row {
		display: flex; justify-content: space-around; border-top: 1px solid #222; padding-top: 25px; margin-bottom: 25px;
		.stat-item { text-align: center; .v { display: block; font-size: 22px; font-weight: 700; } .l { font-size: 11px; color: #666; margin-top: 4px; } }
		.stat-divider { width: 1px; height: 25px; background: #222; }
	}
	
	.nutrition-summary {
		.nutri-bar-item {
			margin-bottom: 15px;
			&:last-child { margin-bottom: 0; }
			.nutri-info { display: flex; justify-content: space-between; font-size: 11px; color: #aaa; margin-bottom: 6px; font-weight: 600; }
			.progress-bg { height: 6px; background: #222; border-radius: 3px; overflow: hidden; }
			.progress-inner { height: 100%; border-radius: 3px; transition: width 0.6s cubic-bezier(0.4, 0, 0.2, 1); }
			.carbs { background: #007aff; }
			.protein { background: #ff9500; }
			.fat { background: #ff3b30; }
		}
	}
}

.action-section {
	display: flex; flex-direction: column; gap: 16px;
	.card-btn {
		background: #f5f5f7; border-radius: 24px; padding: 24px; 
		display: flex; justify-content: space-between; align-items: center;
		transition: all 0.2s ease;
		&:active { transform: scale(0.98); background: #ebebeb; }
		
		.card-info { 
			flex: 1;
			display: flex;
			flex-direction: column;
			margin-right: 15px;
			
			.card-title { 
				font-size: 18px; 
				font-weight: 700; 
				color: #000;
				line-height: 1.3;
				word-break: break-word;
			} 
			.card-desc { 
				font-size: 13px; 
				color: #86868b; 
				margin-top: 4px;
				line-height: 1.4;
				word-break: break-word;
			} 
		}
		.arrow { 
			font-size: 18px; 
			color: #ccc; 
			font-weight: bold;
			flex-shrink: 0;
		}
	}
}
</style>