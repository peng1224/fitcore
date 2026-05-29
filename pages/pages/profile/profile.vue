<template>
	<view class="container">
		<view class="user-info" @tap="handleLogin">
			<image v-if="userInfo.avatarUrl" :src="userInfo.avatarUrl" class="avatar" mode="aspectFill"></image>
			<view v-else class="avatar-placeholder">
				<view v-if="isLoggedIn" class="logged-in-icon"></view>
				<text v-else class="plus">+</text>
			</view>
			<view class="text-area">
				<text class="user-id">{{ userInfo.nickName || '点击登录账户' }}</text>
				<text class="user-status" :class="{ 'online': isLoggedIn }">
					{{ isLoggedIn ? '已连接云端服务' : '未登录' }}
				</text>
			</view>
		</view>
		
		<view class="menu-group">
			<view class="menu-item" @tap="openMetrics">
				<text class="menu-label">身体指标与目标</text>
				<view class="right-part">
					<text v-if="!isMetricsComplete" class="badge">待完善</text>
					<text class="arrow">›</text>
				</view>
			</view>
			<view class="menu-item" v-for="item in ['数据导出', '关于我们']" :key="item">
				<text class="menu-label">{{item}}</text>
				<text class="arrow">›</text>
			</view>
		</view>

		<view v-if="isLoggedIn" class="logout-btn" @tap="confirmLogout">退出登录</view>

		<view class="modal-mask" v-if="showMetricsModal" @tap="closeModal"></view>
		<view class="metrics-modal" :class="{ 'modal-show': showMetricsModal }">
			<view class="modal-header">
				<text class="modal-title">更新身体资料</text>
				<text class="close-icon" @tap="closeModal">✕</text>
			</view>
			
			<scroll-view scroll-y="true" class="modal-scroll-area">
				<view class="modal-body">
					<view class="input-group">
						<text class="group-label">我的目标</text>
						<view class="selector-box">
							<view v-for="t in targets" :key="t.val" class="sel-item" :class="{ active: metrics.goal === t.val }" @tap="metrics.goal = t.val">{{t.text}}</view>
						</view>
					</view>

					<view class="input-group">
						<text class="group-label">性别</text>
						<view class="selector-box">
							<view class="sel-item" :class="{ active: metrics.gender === 'male' }" @tap="metrics.gender = 'male'">男</view>
							<view class="sel-item" :class="{ active: metrics.gender === 'female' }" @tap="metrics.gender = 'female'">女</view>
						</view>
					</view>

					<view class="input-row">
						<view class="input-item">
							<text class="item-label">年龄</text>
							<input type="number" v-model="metrics.age" placeholder="填写" placeholder-style="color:#ccc;font-weight:400" />
						</view>
						<view class="input-item">
							<text class="item-label">身高(cm)</text>
							<input type="number" v-model="metrics.height" placeholder="170" placeholder-style="color:#ccc;font-weight:400" />
						</view>
						<view class="input-item">
							<text class="item-label">体重(kg)</text>
							<input type="digit" v-model="metrics.weight" placeholder="60.0" placeholder-style="color:#ccc;font-weight:400" />
						</view>
					</view>

					<view class="input-group">
						<text class="group-label">日常活动强度</text>
						<view class="selector-box vertical">
							<view v-for="lv in activityLevels" :key="lv.val" class="sel-item" :class="{ active: metrics.activity === lv.val }" @tap="metrics.activity = lv.val">
								<text class="lv-t">{{lv.text}}</text>
								<text class="lv-d">{{lv.desc}}</text>
							</view>
						</view>
					</view>
					
					<view class="form-footer">
						<button class="primary-save-btn" @tap="saveMetrics">保存并同步资料</button>
						<text class="footer-tip">数据将用于计算每日摄入预算</text>
					</view>
				</view>
			</scroll-view>
		</view>
	</view>
</template>

<script setup>
import { ref, reactive, onMounted, toRaw, computed } from 'vue';

// --- 响应式状态定义 ---
const showMetricsModal = ref(false); // 控制弹窗显示
const isLoggedIn = ref(false);      // 登录状态
const userInfo = reactive({ _id: '', nickName: '', avatarUrl: '' }); // 用户基本信息

// 身体指标数据对象
const metrics = reactive({ 
	gender: 'male', 
	age: '',     // 初始设为空字符串，避免显示数字0
	height: '', 
	weight: '', 
	activity: 1.2, 
	goal: 'lose' 
});

// 常量配置
const targets = [
	{ text: '减脂', val: 'lose' },
	{ text: '保持', val: 'keep' },
	{ text: '增肌', val: 'gain' }
];

const activityLevels = [
	{ text: '久坐', desc: '办公室工作，极少运动', val: 1.2 },
	{ text: '轻度', desc: '每周 1-3 次运动', val: 1.375 },
	{ text: '中度', desc: '每周 3-5 次运动', val: 1.55 }
];

// 计算属性：检查基础数据是否填写完整
const isMetricsComplete = computed(() => metrics.age && metrics.height && metrics.weight);

// --- 生命周期钩子 ---
onMounted(() => {
	// 页面挂载时尝试从本地缓存恢复登录状态和数据
	const savedUser = uni.getStorageSync('user_info');
	if (savedUser) {
		Object.assign(userInfo, savedUser);
		isLoggedIn.value = true;
	}
	const savedMetrics = uni.getStorageSync('user_metrics');
	if (savedMetrics) {
		// 恢复数据时，如果发现是0，转换为空字符串以便显示placeholder
		Object.assign(metrics, savedMetrics);
		if(metrics.age == 0) metrics.age = '';
		if(metrics.height == 0) metrics.height = '';
		if(metrics.weight == 0) metrics.weight = '';
	}
});

/**
 * JS事件：Mifflin-St Jeor 算法实现
 * 根据用户填写的指标计算每日能量消耗预算 (TDEE)
 */
const calculateTDEE = (m) => {
    const weight = parseFloat(m.weight);
    const height = parseFloat(m.height);
    const age = parseInt(m.age);
    
    // 1. 计算基础代谢 BMR
    let bmr = 0;
    if (m.gender === 'male') {
        bmr = 10 * weight + 6.25 * height - 5 * age + 5;
    } else {
        bmr = 10 * weight + 6.25 * height - 5 * age - 161;
    }
    
    // 2. 计算总代谢 TDEE
    let tdee = bmr * parseFloat(m.activity);
    
    // 3. 根据目标计算预算
    let budget = tdee;
    
    if (m.goal === 'lose') {
        // 策略：小基数女性采用 15% 的比例缺口，大基数或男性采用 20%
        // 如果是极小基数，缺口控制在 200-300 即可
        const gapRatio = (m.gender === 'female' && weight < 55) ? 0.15 : 0.20;
        let gap = tdee * gapRatio;
        
        // 限制最大缺口不超过 500，防止跨度太大
        if (gap > 500) gap = 500; 
        
        budget = tdee - gap;
        
        // 【安全锁】强制要求预算不能低于 BMR 的 1.1 倍（或者直接不低于 BMR）
        // 保证基本的人体器官运转能量
        if (budget < bmr) {
            budget = bmr; 
        }
    } else if (m.goal === 'gain') {
        // 增肌通常建议增加 10% 左右的盈余
        budget = tdee + (tdee * 0.1);
    }
    
    // 4. 额外修正：针对极低体重的极小值保护
    // 哪怕再小的基数，女性一般建议摄入不低于 1100-1200 kcal
    const absoluteMin = m.gender === 'female' ? 1100 : 1500;
    if (budget < absoluteMin) budget = absoluteMin;

    return Math.round(budget);
};

/**
 * JS事件：打开弹窗
 */
const openMetrics = () => { showMetricsModal.value = true; };

/**
 * JS事件：关闭弹窗
 */
const closeModal = () => { showMetricsModal.value = false; };

/**
 * JS事件：保存身体指标
 * 包含本地持久化存储及同步至云端数据库
 */
const saveMetrics = () => {
	if(!isMetricsComplete.value) {
		uni.showToast({ title: '请填写完整', icon: 'none' });
		return;
	}

	const finalKcalTarget = calculateTDEE(metrics);
	const rawMetrics = toRaw(metrics);
	
	// 本地缓存
	uni.setStorageSync('user_metrics', rawMetrics);
	uni.setStorageSync('user_tdee', finalKcalTarget);

	// 如果已登录，则调用云函数同步
	if (isLoggedIn.value && userInfo._id) {
		uni.showLoading({ title: '同步云端...' });
		uniCloud.callFunction({
			name: 'user-center',
			data: { 
				action: 'updateProfile', 
				uid: userInfo._id,
				userInfo: { 
					metrics: rawMetrics,
					tdee: finalKcalTarget
				} 
			},
			success: () => {
				uni.showToast({ title: '同步成功', icon: 'success' });
				showMetricsModal.value = false;
				uni.$emit('metrics-updated'); // 通知首页更新数据
			},
			complete: () => uni.hideLoading()
		});
	} else {
		uni.showToast({ title: '本地保存成功', icon: 'success' });
		showMetricsModal.value = false;
		uni.$emit('metrics-updated');
	}
};

/**
 * JS事件：微信登录/注册逻辑
 */
const handleLogin = () => {
    if (isLoggedIn.value) return; // 已登录则不执行
    uni.showLoading({ title: '连接中...' });
    
    uni.login({
        provider: 'weixin',
        success: (loginRes) => {
            uniCloud.callFunction({
                name: 'user-center',
                data: { 
                    action: 'upsertUser', 
                    code: loginRes.code,
                    userInfo: { nickName: '新用户', avatarUrl: '' }
                },
                success: (cloudRes) => {
                    const { result } = cloudRes;
                    if (result && result.success) {
                        isLoggedIn.value = true;
                        Object.assign(userInfo, result.data);
                        uni.setStorageSync('user_info', toRaw(userInfo));
                        
                        // 如果云端有指标数据，一并同步到本地
                        if (result.data.metrics) {
                            Object.assign(metrics, result.data.metrics);
                            uni.setStorageSync('user_metrics', toRaw(metrics));
                        }
                        uni.showToast({ title: '登录成功', icon: 'success' });
                        uni.$emit('metrics-updated');
                    } else {
                        uni.showToast({ title: result.msg || '登录失败', icon: 'none' });
                    }
                },
                fail: () => uni.showToast({ title: '网络请求失败', icon: 'none' }),
                complete: () => uni.hideLoading()
            });
        }
    });
};

/**
 * JS事件：退出登录确认
 */
const confirmLogout = () => {
	uni.showModal({
		title: '退出登录',
		content: '退出后将停止云端同步，确定吗？',
		success: (res) => {
			if (res.confirm) {
				isLoggedIn.value = false;
				userInfo._id = '';
				userInfo.nickName = '';
				userInfo.avatarUrl = '';
				uni.removeStorageSync('user_info');
				uni.showToast({ title: '已退出', icon: 'none' });
			}
		}
	});
};
</script>

<style lang="scss" scoped>
/* 页面基础布局 */
.container { padding: 40px 24px; background: #fff; min-height: 100vh; }

.user-info {
	display: flex; align-items: center; margin: 40px 0; padding: 25px; background: #f8f8f8; border-radius: 24px;
	.avatar-placeholder {
		width: 60px; height: 60px; background: #e0e0e0; border-radius: 30px; display: flex; align-items: center; justify-content: center; margin-right: 20px;
		.plus { font-size: 24px; color: #333; }
		.logged-in-icon { width: 30px; height: 30px; background: #000; border-radius: 15px; }
	}
	.avatar { width: 60px; height: 60px; border-radius: 30px; margin-right: 20px; }
	.user-id { font-size: 18px; font-weight: 700; color: #000; display: block; }
	.user-status { font-size: 12px; color: #999; &.online { color: #000; font-weight: 600; } }
}

.menu-group {
	background: #f8f8f8; border-radius: 20px;
	.menu-item {
		display: flex; justify-content: space-between; align-items: center; padding: 20px; border-bottom: 1px solid #eeeeee;
		&:last-child { border: none; }
		.menu-label { font-size: 15px; color: #000; }
		.badge { background: #000; color: #fff; font-size: 10px; padding: 2px 8px; border-radius: 10px; margin-right: 5px; }
		.arrow { color: #ccc; font-size: 20px; }
	}
}

.logout-btn { text-align: center; color: #999; margin-top: 30px; font-size: 14px; padding: 10px; }

/* ==========================================================================
   身体指标弹窗 (全新呼吸感黑白设计)
   ========================================================================== */
.modal-mask { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.6); backdrop-filter: blur(5px); z-index: 99; }

.metrics-modal {
	position: fixed; left: 0; bottom: -100%; width: 100%; 
	background: #fff; border-radius: 32px 32px 0 0; z-index: 100; 
	transition: 0.4s cubic-bezier(0.2, 0.8, 0.2, 1);
	box-sizing: border-box; display: flex; flex-direction: column;
	max-height: 92vh; // 允许弹窗占据更大的空间

	&.modal-show { bottom: 0; }
	
	.modal-header { 
		flex-shrink: 0; padding: 30px 24px 10px;
		display: flex; justify-content: space-between; align-items: center;
		.modal-title { font-size: 22px; font-weight: 900; color: #000; letter-spacing: -0.5px; } 
		.close-icon { padding: 5px; font-size: 20px; color: #000; }
	}
	
	.modal-scroll-area {
		flex: 1; overflow-y: auto;
		.modal-body { padding: 20px 24px calc(40px + env(safe-area-inset-bottom)); }
	}
	
	.input-group { 
		margin-bottom: 30px; 
		.group-label { font-size: 11px; font-weight: 800; color: #999; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 15px; display: block; } 
	}
	
	/* 选项盒子 - 极简黑白 */
	.selector-box {
		display: flex; background: #f5f5f5; border-radius: 16px; padding: 4px; gap: 4px;
		&.vertical { flex-direction: column; gap: 8px; background: transparent; padding: 0; }
		
		.sel-item {
			flex: 1; padding: 14px; text-align: center; border-radius: 12px; font-size: 14px; color: #666; transition: 0.2s;
			background: transparent;
			
			&.active { background: #000; color: #fff; font-weight: 700; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
			
			.lv-t { display: block; font-weight: 700; margin-bottom: 2px; }
			.lv-d { font-size: 11px; opacity: 0.5; }
		}

		&.vertical .sel-item {
			text-align: left; padding: 16px 20px; border: 1.5px solid #f0f0f0;
			&.active { border-color: #000; }
		}
	}
	
	/* 输入行 - 现代感线条感 */
	.input-row { display: flex; gap: 15px; margin-bottom: 30px; }
	.input-item {
		flex: 1; background: #fff; padding: 12px 16px; border-radius: 16px; border: 1.5px solid #f0f0f0; transition: 0.2s;
		&:focus-within { border-color: #000; background: #fff; }
		.item-label { font-size: 10px; color: #999; font-weight: 700; display: block; margin-bottom: 6px; }
		input { font-size: 18px; font-weight: 800; color: #000; height: 28px; }
	}
	
	/* 保存按钮区域 - 融入内容流 */
	.form-footer {
		margin-top: 20px; text-align: center;
		.primary-save-btn {
			background: #000; color: #fff; border-radius: 20px; 
			font-weight: 800; font-size: 17px; height: 64px; line-height: 64px;
			border: none; width: 100%; margin-bottom: 15px;
			box-shadow: 0 10px 25px rgba(0,0,0,0.15);
			
			&:active { opacity: 0.8; transform: scale(0.98); }
		}
		.footer-tip { font-size: 12px; color: #ccc; font-weight: 400; }
	}
}
</style>