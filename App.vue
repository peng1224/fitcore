<script>
export default {
	onLaunch: function() {
		console.log('App Launch')
	},
	onShow: function() {
		// 每次进入小程序都执行归档检查
		this.checkAndUploadYesterday();
	},
	onHide: function() {
		console.log('App Hide')
	},
	methods: {
		async checkAndUploadYesterday() {
			// 1. 获取本地存储的完整信息
			const userInfo = uni.getStorageSync('user_info');
			const intakeHistory = uni.getStorageSync('intake_history') || [];
			const trainingHistory = uni.getStorageSync('training_history') || [];
			
			// 如果没有 openid 或 本地没有记录，不执行上传
			if (!userInfo?.openid) return;
			if (intakeHistory.length === 0 && trainingHistory.length === 0) return;

			// 检查日期：如果记录的日期（last_data_date）不是今天，说明该结算了
			const lastUpdateDate = uni.getStorageSync('last_data_date');
			const now = new Date();
			const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

			if (lastUpdateDate && lastUpdateDate !== today) {
				// 2. 计算热量汇总数据
				const totalIntakeKcal = intakeHistory.reduce((s, item) => s + (Number(item.kcal) || 0), 0);
				const workoutBurn = trainingHistory.reduce((s, item) => s + (Number(item.kcal) || 0), 0);
				const tdee = userInfo.tdee || 2000;

				// 3. 核心补充：计算当日三大营养素总量
				const nutriSummary = intakeHistory.reduce((acc, item) => {
					acc.carbs += Number(item.nutrients?.carbs) || 0;
					acc.protein += Number(item.nutrients?.protein) || 0;
					acc.fat += Number(item.nutrients?.fat) || 0;
					return acc;
				}, { carbs: 0, protein: 0, fat: 0 });

				// 4. 构建上传 Payload
				const payload = {
					openid: userInfo.openid,
					date: lastUpdateDate, // 存入记录发生的日期
					metrics: userInfo.metrics,
					summary: {
						total_intake: totalIntakeKcal,
						total_burn: tdee + workoutBurn,
						net_status: totalIntakeKcal - (tdee + workoutBurn),
						nutrients_total: {
							carbs: Math.round(nutriSummary.carbs),
							protein: Math.round(nutriSummary.protein),
							fat: Math.round(nutriSummary.fat)
						}
					},
					details: {
						food_items: intakeHistory,
						workout_items: trainingHistory
					}
				};

				try {
					// 5. 调用云函数同步
					const res = await uniCloud.callFunction({
						name: 'sync-daily-data',
						data: payload
					});

					if (res.result.code === 200) {
						// 6. 清理本地旧记录，为今天腾地方
						uni.setStorageSync('intake_history', []);
						uni.setStorageSync('training_history', []);
						uni.setStorageSync('today_burn_total', 0);
						uni.setStorageSync('last_data_date', today);
						console.log('昨日数据归档同步成功:', lastUpdateDate);
					}
				} catch (e) {
					console.error('上传云端失败:', e);
				}
			} else if (!lastUpdateDate) {
				// 新用户初始化日期标识
				uni.setStorageSync('last_data_date', today);
			}
		}
	}
}
</script>

<style>
	/* 每个页面公共css */
	page {
		background-color: #f8f8f9;
		font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
	}
</style>