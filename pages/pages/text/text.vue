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

		<view class="data-board" v-if="selectedDayData">
			<view class="board-header">
				<text class="date-display">{{ formatDisplayDate(selectedDate) }}</text>
				<view class="status-tag" :class="selectedDayData.summary.net_status < 0 ? 'gap' : 'surplus'">
					{{ selectedDayData.summary.net_status < 0 ? '热量缺口' : '热量盈余' }}
				</view>
			</view>
			
			<view class="main-stats">
				<view class="stat-box">
					<text class="val">{{ selectedDayData.summary.total_intake }}</text>
					<text class="lab">摄入 kcal</text>
				</view>
				<view class="stat-divider"></view>
				<view class="stat-box">
					<text class="val">{{ selectedDayData.summary.total_burn }}</text>
					<text class="lab">消耗 kcal</text>
				</view>
				<view class="stat-divider"></view>
				<view class="stat-box">
					<text class="val" :class="selectedDayData.summary.net_status < 0 ? 'green' : 'orange'">
						{{ selectedDayData.summary.net_status > 0 ? '+' : '' }}{{ selectedDayData.summary.net_status }}
					</text>
					<text class="lab">净值 kcal</text>
				</view>
			</view>

			<view class="nutri-bar-group">
				<view class="bar-item" v-for="(v, k) in {carbs:'碳水', protein:'蛋白质', fat:'脂肪'}" :key="k">
					<text class="b-lab">{{ v }}</text>
					<view class="b-track">
						<view class="b-fill" :style="{ width: getNutriPercent(k) + '%', backgroundColor: getNutriColor(k) }"></view>
					</view>
					<text class="b-val">{{ Math.round(selectedDayData.summary.nutrients_total[k]) }}g</text>
				</view>
			</view>
		</view>

		<scroll-view scroll-y class="detail-scroll">
			<view v-if="!selectedDayData" class="empty-state">
				<text class="e-icon">☕</text>
				<text class="e-text">{{ selectedDate }} 暂无记录</text>
			</view>

			<view v-else class="items-wrap">
				<view class="section-title">当日明细</view>
				<view class="log-card" v-for="(f, i) in selectedDayData.details.food_items" :key="'f'+i">
					<view class="l-left">
						<text class="l-icon">🥗</text>
						<view>
							<text class="l-name">{{ f.name }}</text>
							<text class="l-sub">{{ f.amount }}{{ f.unit }}</text>
						</view>
					</view>
					<text class="l-energy">+{{ f.kcal }}</text>
				</view>

				<view class="log-card" v-for="(w, i) in selectedDayData.details.workout_items" :key="'w'+i">
					<view class="l-left">
						<text class="l-icon">🏋️</text>
						<view>
							<text class="l-name">{{ w.name }}</text>
							<text class="l-sub">{{ w.duration || w.sets.length }}单位</text>
						</view>
					</view>
					<text class="l-energy burn">-{{ w.kcal }}</text>
				</view>
			</view>
			<view style="height: 60rpx;"></view>
		</scroll-view>
	</view>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';

const todayStr = new Date().toISOString().split('T')[0];
const selectedDate = ref(todayStr);
const viewYear = ref(new Date().getFullYear());
const viewMonth = ref(new Date().getMonth()); // 0-11
const historyList = ref([]);
const isLoading = ref(false);

// --- 1. 模拟大量临时数据 ---
const loadMockData = () => {
	const mock = [
		{
			date: "2026-04-01",
			summary: { net_status: -520, total_intake: 1680, total_burn: 2200, nutrients_total: { carbs: 180, protein: 135, fat: 52 } },
			details: {
				food_items: [{ name: '香煎鸡胸肉沙拉', amount: 1, unit: '份', kcal: 450, nutrients: { protein: 45 } }, { name: '糙米饭', amount: 150, unit: 'g', kcal: 210, nutrients: { protein: 5 } }],
				workout_items: [{ name: '力量训练: 胸部', type: 'strength', sets: [1,2,3,4], kcal: 350, intensityLabel: '高' }, { name: '有氧: 慢跑', type: 'cardio', duration: 30, kcal: 300 }]
			}
		},
		{
			date: "2026-03-31",
			summary: { net_status: 150, total_intake: 2300, total_burn: 2150, nutrients_total: { carbs: 280, protein: 110, fat: 85 } },
			details: {
				food_items: [{ name: '和府捞面', amount: 1, unit: '碗', kcal: 850, nutrients: { protein: 25 } }, { name: '奶茶', amount: 1, unit: '杯', kcal: 450, nutrients: { protein: 2 } }],
				workout_items: [{ name: '日常步行', type: 'cardio', duration: 60, kcal: 200 }]
			}
		},
		{
			date: "2026-03-30",
			summary: { net_status: -400, total_intake: 1800, total_burn: 2200, nutrients_total: { carbs: 200, protein: 150, fat: 40 } },
			details: {
				food_items: [{ name: '乳清蛋白粉', amount: 2, unit: '勺', kcal: 240, nutrients: { protein: 48 } }],
				workout_items: [{ name: '背部大重量训练', type: 'strength', sets: [1,2,3,4,5], kcal: 500 }]
			}
		}
	];
	historyList.value = mock;
};

// --- 2. 日历核心逻辑 ---
const calendarDays = computed(() => {
	const year = viewYear.value;
	const month = viewMonth.value;
	
	// 本月第一天是周几 (0是周日) -> 转换为 1是周一
	let firstDay = new Date(year, month, 1).getDay();
	if (firstDay === 0) firstDay = 7;
	
	const days = [];
	// 填充上月末尾
	const prevMonthLastDate = new Date(year, month, 0).getDate();
	for (let i = firstDay - 1; i > 0; i--) {
		days.push({ date: prevMonthLastDate - i + 1, isCurrentMonth: false, fullDate: '' });
	}
	
	// 填充本月
	const currentMonthLastDate = new Date(year, month + 1, 0).getDate();
	for (let i = 1; i <= currentMonthLastDate; i++) {
		const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
		days.push({ date: i, isCurrentMonth: true, fullDate: dateStr });
	}
	
	// 填充下月开头 (补齐42格)
	const remain = 42 - days.length;
	for (let i = 1; i <= remain; i++) {
		days.push({ date: i, isCurrentMonth: false, fullDate: '' });
	}
	return days;
});

const changeMonth = (delta) => {
	let newMonth = viewMonth.value + delta;
	if (newMonth > 11) {
		viewYear.value++;
		viewMonth.value = 0;
	} else if (newMonth < 0) {
		viewYear.value--;
		viewMonth.value = 11;
	} else {
		viewMonth.value = newMonth;
	}
};

// --- 3. 交互逻辑 ---
const selectedDayData = computed(() => {
	return historyList.value.find(item => item.date === selectedDate.value);
});

const onDateSelect = (item) => {
	if (item.fullDate) selectedDate.value = item.fullDate;
};

const getDateStatus = (date) => {
	const day = historyList.value.find(item => item.date === date);
	if (!day) return null;
	return day.summary.net_status < 0 ? 'dot-green' : 'dot-orange';
};

const getNutriPercent = (key) => {
	if (!selectedDayData.value) return 0;
	const val = selectedDayData.value.summary.nutrients_total[key];
	const max = key === 'carbs' ? 300 : (key === 'protein' ? 200 : 100); // 假设参考线
	return Math.min((val / max) * 100, 100);
};

const getNutriColor = (k) => {
	return k === 'carbs' ? '#007AFF' : (k === 'protein' ? '#FF9500' : '#FF3B30');
};

const formatDisplayDate = (date) => {
	if (!date) return '';
	const [y, m, d] = date.split('-');
	return `${m}月${d}日明细`;
};

onMounted(() => {
	loadMockData(); // 先加载模拟数据看效果
});
</script>

<style lang="scss" scoped>
.container { min-height: 100vh; background: #F2F2F7; }

/* 月历网格样式 */
.calendar-section {
	background: #fff; padding: 30rpx; border-radius: 0 0 50rpx 50rpx;
	box-shadow: 0 10rpx 40rpx rgba(0,0,0,0.04);
	
	.month-bar {
		display: flex; justify-content: space-between; align-items: center; margin-bottom: 40rpx;
		.current-month { font-size: 36rpx; font-weight: 900; color: #000; }
		.month-nav { padding: 10rpx 20rpx; color: #ccc; font-size: 24rpx; }
	}
	
	.week-header {
		display: flex; margin-bottom: 20rpx;
		text { flex: 1; text-align: center; font-size: 20rpx; color: #999; font-weight: 600; }
	}
	
	.calendar-grid {
		display: flex; flex-wrap: wrap;
		.grid-item {
			width: 14.28%; height: 100rpx; display: flex; flex-direction: column; align-items: center; justify-content: center;
			position: relative; transition: all 0.2s;
			
			.date-num { font-size: 28rpx; font-weight: 600; color: #333; z-index: 2; }
			.dot-box { height: 8rpx; margin-top: 6rpx; display: flex; gap: 4rpx; }
			.dot { width: 6rpx; height: 6rpx; border-radius: 50%; }
			.dot-green { background: #34c759; }
			.dot-orange { background: #ff9500; }
			
			&.not-current { opacity: 0.2; }
			&.active {
				&::after {
					content: ''; position: absolute; width: 70rpx; height: 70rpx; 
					background: #000; border-radius: 20rpx; z-index: 1;
				}
				.date-num { color: #fff; }
			}
			&.is-today .date-num { color: #007AFF; text-decoration: underline; }
		}
	}
}

/* 数据面板 */
.data-board {
	margin: 30rpx; background: #fff; border-radius: 40rpx; padding: 40rpx;
	.board-header {
		display: flex; justify-content: space-between; align-items: center; margin-bottom: 30rpx;
		.date-display { font-size: 28rpx; font-weight: 800; }
		.status-tag {
			font-size: 20rpx; padding: 6rpx 16rpx; border-radius: 10rpx; font-weight: 700;
			&.gap { background: #E8F5E9; color: #34c759; }
			&.surplus { background: #FFF3E0; color: #FF9500; }
		}
	}
	
	.main-stats {
		display: flex; justify-content: space-around; align-items: center; margin-bottom: 40rpx;
		.stat-box {
			text-align: center;
			.val { font-size: 34rpx; font-weight: 900; display: block; }
			.lab { font-size: 18rpx; color: #999; margin-top: 6rpx; }
			.green { color: #34c759; }
			.orange { color: #FF9500; }
		}
		.stat-divider { width: 1rpx; height: 40rpx; background: #eee; }
	}
}

.nutri-bar-group {
	.bar-item {
		display: flex; align-items: center; margin-bottom: 16rpx;
		.b-lab { width: 80rpx; font-size: 20rpx; color: #666; font-weight: 600; }
		.b-track { flex: 1; height: 8rpx; background: #f0f0f0; border-radius: 10rpx; margin: 0 20rpx; overflow: hidden; }
		.b-fill { height: 100%; border-radius: 10rpx; transition: width 0.5s ease; }
		.b-val { width: 60rpx; font-size: 20rpx; font-weight: 700; text-align: right; }
	}
}

/* 明细列表 */
.detail-scroll {
	padding: 0 30rpx;
	.section-title { font-size: 24rpx; font-weight: 800; margin-bottom: 20rpx; color: #666; }
	.log-card {
		background: #fff; padding: 30rpx; border-radius: 30rpx; display: flex; justify-content: space-between; align-items: center; margin-bottom: 20rpx;
		.l-left {
			display: flex; align-items: center;
			.l-icon { font-size: 40rpx; margin-right: 20rpx; }
			.l-name { font-size: 26rpx; font-weight: 700; display: block; }
			.l-sub { font-size: 20rpx; color: #bbb; }
		}
		.l-energy {
			font-size: 26rpx; font-weight: 800; color: #FF3B30;
			&.burn { color: #34c759; }
		}
	}
}

.empty-state {
	padding: 100rpx 0; text-align: center;
	.e-icon { font-size: 80rpx; display: block; margin-bottom: 20rpx; opacity: 0.3; }
	.e-text { font-size: 24rpx; color: #ccc; }
}
</style>