<template>
	<view class="container">
		<view class="summary-card">
			<view class="summary-header">
				<text class="summary-label">本周累积统计 (kcal)</text>
				<view class="summary-badge">自然周结算</view>
			</view>
			<text class="summary-value">
				{{ weeklyStats.netTotal > 0 ? '+' : '' }}{{ formatNumber(weeklyStats.netTotal) }}
			</text>
			<view class="summary-footer">
				<text class="footer-text">本周摄入 {{ formatNumber(weeklyStats.intakeSum) }} / 消耗 {{ formatNumber(weeklyStats.burnSum) }}</text>
			</view>
		</view>

		<view v-if="isLoading" class="loading-box">
			<text class="loading-text">正在调取云端数据...</text>
		</view>

		<view v-else-if="historyList.length === 0" class="empty-box">
			<text class="empty-icon">📂</text>
			<text class="empty-text">尚无历史存档，数据将在每日结算后生成</text>
		</view>

		<view v-else class="history-list">
			<view class="day-group" v-for="(day, index) in historyList" :key="index">
				<view class="day-header">
					<text class="day-date">{{ day.date }}</text>
					<view class="net-tag" :class="day.summary.net_status < 0 ? 'deficit' : 'surplus'">
						{{ day.summary.net_status < 0 ? '热量缺口' : '热量盈余' }} {{ Math.abs(day.summary.net_status) }}
					</view>
				</view>

				<view class="day-card">
					<view class="mini-stats">
						<text>摄入 {{ day.summary.total_intake }}</text>
						<text class="split">|</text>
						<text>总消耗 {{ day.summary.total_burn }}</text>
					</view>

					<view class="day-nutri-overview">
						<view class="n-item">
							<text class="n-val">{{ Math.round(day.summary.nutrients_total?.carbs || 0) }}g</text>
							<text class="n-lab">碳水</text>
						</view>
						<view class="n-item">
							<text class="n-val">{{ Math.round(day.summary.nutrients_total?.protein || 0) }}g</text>
							<text class="n-lab">蛋白质</text>
						</view>
						<view class="n-item">
							<text class="n-val">{{ Math.round(day.summary.nutrients_total?.fat || 0) }}g</text>
							<text class="n-lab">脂肪</text>
						</view>
					</view>

					<view class="details-section">
						<view class="detail-block" v-if="day.details.food_items && day.details.food_items.length">
							<view class="block-title">🥗 饮食明细</view>
							<view class="item-row" v-for="(food, fIdx) in day.details.food_items" :key="fIdx">
								<view class="item-main">
									<text class="item-name">{{ food.name }}</text>
									<text class="item-info">{{ food.amount }}{{ food.unit }} · {{ food.kcal }}kcal</text>
								</view>
								<view class="nutri-tags">
									<text class="n-tag c">C {{ Math.round(food.nutrients.carbs) }}</text>
									<text class="n-tag p">P {{ Math.round(food.nutrients.protein) }}</text>
									<text class="n-tag f">F {{ Math.round(food.nutrients.fat) }}</text>
								</view>
							</view>
						</view>

						<view class="detail-block" v-if="day.details.workout_items && day.details.workout_items.length">
							<view class="block-title">🏋️ 训练内容</view>
							<view class="item-row" v-for="(workout, wIdx) in day.details.workout_items" :key="wIdx">
								<view class="item-main">
									<text class="item-name">{{ workout.name }}</text>
									<text class="item-info">
										{{ workout.type === 'cardio' ? workout.duration + '分钟' : workout.sets.length + '组' }} 
										· {{ workout.kcal }}kcal
									</text>
								</view>
								<text class="intensity-tag" v-if="workout.intensityLabel">{{ workout.intensityLabel }}</text>
							</view>
						</view>
					</view>
				</view>
			</view>
		</view>
		<view style="height: 50px;"></view>
	</view>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';

const historyList = ref([]);
const isLoading = ref(false);

/**
 * 1. 从云端调取真实数据
 */
const fetchHistory = async () => {
	const userInfo = uni.getStorageSync('user_info');
	const openid = userInfo?.openid;
	
	console.log('【前端】准备获取历史数据，当前 OpenID:', openid);

	if (!openid) {
		console.error('【前端】错误：未获取到 OpenID，请检查登录状态');
		return;
	}

	isLoading.value = true;
	try {
		const res = await uniCloud.callFunction({
			name: 'get-history-list',
			data: { openid: openid }
		});

		console.log('【前端】云函数返回原始结果:', res);

		if (res.result && res.result.code === 200) {
			historyList.value = res.result.data;
			console.log('【前端】成功赋值 historyList，长度:', historyList.value.length);
		} else {
			console.warn('【前端】业务逻辑失败，错误信息:', res.result?.msg);
		}
	} catch (e) {
		console.error('【前端】云函数调用抛出异常:', e);
		uni.showToast({ title: '加载历史失败', icon: 'none' });
	} finally {
		isLoading.value = false;
	}
};

/**
 * 2. 自然周累计逻辑 (基于 historyList 计算)
 */
const weeklyStats = computed(() => {
	let intakeSum = 0, burnSum = 0, netTotal = 0;
	
	const now = new Date();
	const dayOfWeek = now.getDay() || 7; 
	// 本周一的零点
	const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (dayOfWeek - 1));
	monday.setHours(0, 0, 0, 0);

	historyList.value.forEach(day => {
	    // 强制处理 YYYY-MM-DD 格式，防止浏览器解析差异
	    const recordDate = new Date(day.date.replace(/-/g, '/')).getTime(); 
	    if (recordDate >= monday.getTime()) {
	        intakeSum += Number(day.summary.total_intake || 0);
	        burnSum += Number(day.summary.total_burn || 0);
	        netTotal += Number(day.summary.net_status || 0);
	    }
	});
	
	return { intakeSum, burnSum, netTotal };
});

onMounted(() => {
	fetchHistory();
});

const formatNumber = (num) => {
	return num ? num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",") : 0;
};
</script>

<style lang="scss" scoped>
/* 此处保持你之前的 CSS 样式即可，无需大幅修改 */
.container { padding: 20px; background: #F2F2F7; min-height: 100vh; }

.summary-card {
	background: #000; border-radius: 24px; padding: 25px; margin-bottom: 25px; color: #fff;
	.summary-header {
		display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;
		.summary-label { font-size: 13px; opacity: 0.6; font-weight: 500; }
		.summary-badge { background: #34c759; color: #fff; font-size: 10px; padding: 4px 10px; border-radius: 50px; font-weight: 700; }
	}
	.summary-value { font-size: 38px; font-weight: 800; display: block; margin-bottom: 10px; letter-spacing: -1px; }
	.summary-footer { .footer-text { font-size: 12px; opacity: 0.5; font-weight: 400; } }
}

.day-group {
	margin-bottom: 30px;
	.day-header {
		display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; padding: 0 5px;
		.day-date { font-size: 17px; font-weight: 800; color: #000; }
		.net-tag {
			font-size: 11px; padding: 4px 12px; border-radius: 50px; font-weight: 700;
			&.deficit { background: #E8F5E9; color: #34c759; }
			&.surplus { background: #FFF3E0; color: #FF9500; }
		}
	}
}

.day-card {
	background: #fff; border-radius: 20px; padding: 20px; box-shadow: 0 4px 15px rgba(0,0,0,0.03);
	.mini-stats {
		font-size: 13px; color: #666; font-weight: 600; margin-bottom: 20px;
		.split { margin: 0 10px; color: #eee; }
	}
}

.day-nutri-overview {
	display: flex; justify-content: space-around; background: #F9F9FB; border-radius: 15px; padding: 15px 0; margin-bottom: 20px;
	.n-item {
		text-align: center;
		.n-val { font-size: 16px; font-weight: 800; color: #000; display: block; }
		.n-lab { font-size: 10px; color: #999; font-weight: 600; text-transform: uppercase; }
	}
}

.detail-block {
	margin-bottom: 20px;
	.block-title { font-size: 13px; font-weight: 800; color: #000; margin-bottom: 12px; }
	.item-row {
		display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;
		&:last-child { margin-bottom: 0; }
		.item-name { font-size: 14px; font-weight: 700; color: #333; display: block; }
		.item-info { font-size: 11px; color: #999; }
		.nutri-tags {
			display: flex; gap: 4px;
			.n-tag {
				font-size: 9px; font-weight: 700; padding: 2px 6px; border-radius: 4px;
				&.c { background: #eef7ff; color: #007aff; }
				&.p { background: #fff7ee; color: #ff9500; }
				&.f { background: #fff2f1; color: #ff3b30; }
			}
		}
		.intensity-tag { font-size: 10px; background: #f5f5f7; color: #666; padding: 2px 8px; border-radius: 4px; font-weight: 600; }
	}
}

.loading-box, .empty-box {
	padding: 100rpx 0; text-align: center;
	.loading-text, .empty-text { font-size: 13px; color: #999; }
	.empty-icon { font-size: 40px; display: block; margin-bottom: 20rpx; }
}
</style>