<template>
	<view class="container">
		<view class="calendar-section">
			<view class="month-bar">
				<view class="month-nav" @tap="changeMonth(-1)">◀</view>
				<text class="current-month">{{ viewYear }}年 {{ viewMonth + 1 }}月</text>
				<view class="month-nav" @tap="changeMonth(1)">▶</view>
			</view>
			
			<view class="week-header">
				<text v-for="w in ['一','二','三','四','五','六','日']" :key="w">{{ w }}</text>
			</view>

			<view class="calendar-grid">
				<view 
					v-for="(item, index) in calendarDays" 
					:key="index" 
					class="grid-item"
					:class="{ 
						'not-current': !item.isCurrentMonth, 
						'active': selectedDate === item.fullDate,
						'is-today': item.fullDate === todayStr
					}"
					@tap="onDateSelect(item)"
				>
					<text class="date-num">{{ item.date }}</text>
					<view class="dot-box">
						<view v-if="getDateStatus(item.fullDate)" :class="['dot', getDateStatus(item.fullDate)]"></view>
					</view>
				</view>
			</view>
		</view>

		<view class="summary-card" v-if="selectedDayData">
			<view class="summary-header">
				<text class="summary-label">当日收支统计 (kcal)</text>
				<view class="summary-badge" :class="selectedDayData.summary.net_status < 0 ? 'gap' : 'surplus'">
					{{ selectedDayData.summary.net_status < 0 ? '热量缺口' : '热量盈余' }}
				</view>
			</view>
			<text class="summary-value">
				{{ selectedDayData.summary.net_status > 0 ? '+' : '' }}{{ formatNumber(selectedDayData.summary.net_status) }}
			</text>
			<view class="summary-footer">
				<text class="footer-text">摄入 {{ formatNumber(selectedDayData.summary.total_intake) }} / 消耗 {{ formatNumber(selectedDayData.summary.total_burn) }}</text>
			</view>
		</view>

		<view v-if="isLoading" class="loading-box">
			<text class="loading-text">正在调取云端数据...</text>
		</view>

		<view v-else-if="!selectedDayData" class="empty-box">
			<text class="empty-icon">📂</text>
			<text class="empty-text">{{ selectedDate }} 暂无存档数据</text>
		</view>

		<scroll-view scroll-y class="detail-scroll" v-else>
			<view class="day-card">
				<view class="day-nutri-overview">
					<view class="n-item">
						<text class="n-val">{{ Math.round(selectedDayData.summary.nutrients_total?.carbs || 0) }}g</text>
						<text class="n-lab">碳水</text>
					</view>
					<view class="n-item">
						<text class="n-val">{{ Math.round(selectedDayData.summary.nutrients_total?.protein || 0) }}g</text>
						<text class="n-lab">蛋白质</text>
					</view>
					<view class="n-item">
						<text class="n-val">{{ Math.round(selectedDayData.summary.nutrients_total?.fat || 0) }}g</text>
						<text class="n-lab">脂肪</text>
					</view>
				</view>

				<view class="details-section">
					<view class="detail-block" v-if="selectedDayData.details.food_items && selectedDayData.details.food_items.length">
						<view class="block-title">🥗 饮食明细</view>
						<view class="item-row" v-for="(food, fIdx) in selectedDayData.details.food_items" :key="fIdx">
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

					<view class="detail-block" v-if="selectedDayData.details.workout_items && selectedDayData.details.workout_items.length">
						<view class="block-title">🏋️ 训练内容</view>
						<view class="item-row" v-for="(workout, wIdx) in selectedDayData.details.workout_items" :key="wIdx">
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
		</scroll-view>
		<view style="height: 50px;"></view>
	</view>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';

const historyList = ref([]);
const isLoading = ref(false);
const todayStr = new Date().toISOString().split('T')[0];
const selectedDate = ref(todayStr); // 记录当前选中的日期
const viewYear = ref(new Date().getFullYear());
const viewMonth = ref(new Date().getMonth()); // 0-11

/**
 * 1. 从云端调取真实数据 (完整保留原有注释与逻辑)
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
			name: 'get-history-list', // 调用你提供的云函数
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
 * [新增] 2. 月历网格计算逻辑
 */
const calendarDays = computed(() => {
	const year = viewYear.value;
	const month = viewMonth.value;
	let firstDay = new Date(year, month, 1).getDay();
	if (firstDay === 0) firstDay = 7;
	
	const days = [];
	const prevMonthLastDate = new Date(year, month, 0).getDate();
	for (let i = firstDay - 1; i > 0; i--) {
		days.push({ date: prevMonthLastDate - i + 1, isCurrentMonth: false, fullDate: '' });
	}
	
	const currentMonthLastDate = new Date(year, month + 1, 0).getDate();
	for (let i = 1; i <= currentMonthLastDate; i++) {
		const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
		days.push({ date: i, isCurrentMonth: true, fullDate: dateStr });
	}
	
	const remain = 42 - days.length;
	for (let i = 1; i <= remain; i++) {
		days.push({ date: i, isCurrentMonth: false, fullDate: '' });
	}
	return days;
});

/**
 * [修改] 3. 选中日期的数据过滤
 */
const selectedDayData = computed(() => {
	return historyList.value.find(item => item.date === selectedDate.value);
});

/**
 * 4. 事件处理
 */
const onDateSelect = (item) => {
	if (item.fullDate) selectedDate.value = item.fullDate;
};

const changeMonth = (delta) => {
	let newMonth = viewMonth.value + delta;
	if (newMonth > 11) { viewYear.value++; viewMonth.value = 0; }
	else if (newMonth < 0) { viewYear.value--; viewMonth.value = 11; }
	else { viewMonth.value = newMonth; }
};

const getDateStatus = (date) => {
	const day = historyList.value.find(item => item.date === date);
	if (!day) return null;
	// 延续原有的 status 判断逻辑：负数为缺口(绿)，正数为盈余(橙)
	return day.summary.net_status < 0 ? 'dot-green' : 'dot-orange';
};

/**
 * 5. 保留原有工具函数
 */
const formatNumber = (num) => {
	return num ? Math.abs(num).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",") : 0;
};

onMounted(() => {
	fetchHistory();
});
</script>

<style lang="scss" scoped>
.container { padding: 0; background: #F2F2F7; min-height: 100vh; }

/* [新增] 月历组件样式 */
.calendar-section {
	background: #fff; padding: 30rpx 30rpx 40rpx; border-radius: 0 0 50rpx 50rpx;
	box-shadow: 0 10rpx 40rpx rgba(0,0,0,0.04); margin-bottom: 20rpx;
	
	.month-bar {
		display: flex; justify-content: space-between; align-items: center; margin-bottom: 30rpx;
		.current-month { font-size: 34rpx; font-weight: 900; color: #000; }
		.month-nav { padding: 10rpx 20rpx; color: #ccc; }
	}
	.week-header {
		display: flex; margin-bottom: 20rpx;
		text { flex: 1; text-align: center; font-size: 20rpx; color: #999; font-weight: 600; }
	}
	.calendar-grid {
		display: flex; flex-wrap: wrap;
		.grid-item {
			width: 14.28%; height: 90rpx; display: flex; flex-direction: column; align-items: center; justify-content: center;
			position: relative;
			.date-num { font-size: 26rpx; font-weight: 700; color: #333; z-index: 2; }
			.dot-box { height: 6rpx; margin-top: 4rpx; .dot { width: 6rpx; height: 6rpx; border-radius: 50%; } }
			.dot-green { background: #34c759; }
			.dot-orange { background: #ff9500; }
			&.not-current { opacity: 0.15; }
			&.active {
				&::after { content: ''; position: absolute; width: 66rpx; height: 66rpx; background: #000; border-radius: 20rpx; z-index: 1; }
				.date-num { color: #fff; }
			}
		}
	}
}

/* [延续] 总结卡片样式 */
.summary-card {
	background: #000; border-radius: 24px; padding: 25px; margin: 0 30rpx 25rpx; color: #fff;
	.summary-header {
		display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;
		.summary-label { font-size: 13px; opacity: 0.6; font-weight: 500; }
		.summary-badge { 
			font-size: 10px; padding: 4px 10px; border-radius: 50px; font-weight: 700; 
			&.gap { background: #34c759; color: #fff; }
			&.surplus { background: #ff9500; color: #fff; }
		}
	}
	.summary-value { font-size: 38px; font-weight: 800; display: block; margin-bottom: 10px; letter-spacing: -1px; }
	.summary-footer { .footer-text { font-size: 12px; opacity: 0.5; font-weight: 400; } }
}

/* [延续] 详情内容样式 */
.day-card {
	background: #fff; border-radius: 24px; padding: 20px; margin: 0 30rpx;
	box-shadow: 0 4px 15px rgba(0,0,0,0.03);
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