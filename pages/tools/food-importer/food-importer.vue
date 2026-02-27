<template>
	<view class="importer-container">
		<view class="header">
			<text class="title">数据一键入库</text>
			<text class="subtitle">无需配置Schema，直接写入云端集合</text>
		</view>

		<view class="mode-selector">
			<view :class="['tab', mode === 'form' ? 'active' : '']" @click="mode = 'form'">单条表单</view>
			<view :class="['tab', mode === 'json' ? 'active' : '']" @click="mode = 'json'">JSON 粘贴</view>
		</view>

		<view v-if="mode === 'form'">
			<view class="form-section">
				<view class="input-group">
					<text>食物名称:</text>
					<input v-model="form.name" placeholder="必填" />
				</view>
				<view class="input-group">
					<text>图标/Emoji:</text>
					<input v-model="form.icon" placeholder="如: 🍎" />
				</view>
			</view>

			<view class="form-section">
				<view class="section-title">营养数据 (每 100g/ml)</view>
				<view class="grid-inputs">
					<view class="input-item"><text>热量(kcal)</text><input type="digit" v-model="form.kcal" /></view>
					<view class="input-item"><text>蛋白质(g)</text><input type="digit" v-model="form.protein" /></view>
					<view class="input-item"><text>碳水(g)</text><input type="digit" v-model="form.carbs" /></view>
					<view class="input-item"><text>脂肪(g)</text><input type="digit" v-model="form.fat" /></view>
					<view class="input-item"><text>GI值</text><input type="digit" v-model="form.giValue" /></view>
				</view>
			</view>

			<view class="form-section">
				<view class="section-title">估算单位 (可不填)</view>
				<view v-for="(unit, index) in form.altUnits" :key="index" class="unit-row">
					<input v-model="unit.label" placeholder="个/根" />
					<input type="digit" v-model="unit.weight" placeholder="克重" />
					<text class="del" @click="form.altUnits.splice(index,1)">✕</text>
				</view>
				<button class="small-btn" @click="form.altUnits.push({label:'', weight:''})">+ 增加一行单位</button>
			</view>
		</view>

		<view v-else class="json-section">
			<textarea v-model="jsonContent" placeholder="在此粘贴 JSON 数组..." maxlength="-1" />
			<view class="help-tips">支持 [{...},{...}] 格式</view>
		</view>

		<view class="footer">
			<button class="submit-btn" :loading="loading" @click="handleUpload">
				{{ mode === 'form' ? '上传单条到云数据库' : '批量解析并同步' }}
			</button>
			<view class="db-info">目标集合：food-db</view>
		</view>
	</view>
</template>

<script setup>
import { ref } from 'vue';

const mode = ref('form');
const loading = ref(false);
const jsonContent = ref('');
const form = ref({
	name: '', icon: '', kcal: '', protein: '', carbs: '', fat: '', giValue: 50, altUnits: []
});

// 数据标准化处理
const prepareData = (item) => ({
	name: item.name,
	icon: item.icon || '🍏',
	kcal: parseFloat(item.kcal) || 0,
	protein: parseFloat(item.protein) || 0,
	carbs: parseFloat(item.carbs) || 0,
	fat: parseFloat(item.fat) || 0,
	giValue: parseInt(item.giValue) || 0,
	altUnits: (item.altUnits || []).filter(u => u.label).map(u => ({
		label: u.label,
		weight: parseFloat(u.weight) || 0
	})),
	_isSystem: true, // 标记为系统全局数据
	create_time: Date.now()
});

const handleUpload = async () => {
	if (loading.value) return;
	
	let finalBatch = [];
	if (mode.value === 'form') {
		if (!form.value.name) return uni.showToast({title:'名字必填', icon:'none'});
		finalBatch.push(prepareData(form.value));
	} else {
		try {
			const arr = JSON.parse(jsonContent.value);
			finalBatch = (Array.isArray(arr) ? arr : [arr]).map(prepareData);
		} catch (e) {
			return uni.showModal({title:'格式错误', content:'请确认JSON数组格式正确'});
		}
	}

	loading.value = true;
	try {
		// --- 修改这里：调用云函数替代直接写入 ---
		const res = await uniCloud.callFunction({
			name: 'add-food',
			data: finalBatch
		});
		
		if (res.result.id || (res.result.ids && res.result.ids.length > 0)) {
			uni.showToast({ title: `成功入库${finalBatch.length}条` });
			if(mode.value === 'form') {
				form.value = { name:'', icon:'', kcal:'', protein:'', carbs:'', fat:'', giValue:50, altUnits:[] };
			} else {
				jsonContent.value = '';
			}
		} else {
			throw new Error('云函数未返回正确结果');
		}
	} catch (err) {
		console.error('上传失败：', err);
		uni.showModal({
			title: '上传失败',
			content: '请检查云函数是否部署成功：' + err.message,
			showCancel: false
		});
	} finally {
		loading.value = false;
	}
};
</script>

<style lang="scss" scoped>
.importer-container { padding: 40rpx 30rpx; background: #f4f6f9; min-height: 100vh; padding-bottom: 240rpx; }
.header { margin-bottom: 40rpx; 
	.title { font-size: 48rpx; font-weight: 800; color: #1a1a1a; }
	.subtitle { font-size: 24rpx; color: #666; margin-top: 8rpx; display: block; }
}

.mode-selector { display: flex; background: #e0e0e0; padding: 8rpx; border-radius: 16rpx; margin-bottom: 30rpx; 
	.tab { flex: 1; text-align: center; padding: 20rpx; font-size: 28rpx; border-radius: 12rpx; transition: 0.3s;
		&.active { background: #fff; font-weight: bold; color: #007aff; }
	}
}

.form-section { background: #fff; border-radius: 24rpx; padding: 30rpx; margin-bottom: 30rpx; box-shadow: 0 4rpx 20rpx rgba(0,0,0,0.03);
	.section-title { font-size: 24rpx; color: #999; margin-bottom: 24rpx; display: block; }
}

.input-group { display: flex; align-items: center; height: 100rpx; border-bottom: 1px solid #f0f0f0; 
	text { width: 160rpx; font-size: 28rpx; color: #333; }
	input { flex: 1; font-size: 28rpx; text-align: right; }
}

.grid-inputs { display: grid; grid-template-columns: 1fr 1fr; gap: 20rpx; 
	.input-item { background: #fdfdfd; border: 1px solid #f0f0f0; padding: 20rpx; border-radius: 16rpx;
		text { font-size: 20rpx; color: #888; margin-bottom: 10rpx; display: block; }
		input { font-size: 36rpx; font-weight: bold; color: #333; }
	}
}

.unit-row { display: flex; gap: 10rpx; margin-bottom: 16rpx; align-items: center;
	input { background: #f8f8f8; padding: 16rpx; border-radius: 10rpx; font-size: 26rpx; flex: 1; border: 1px solid #eee; }
	.del { color: #ff4d4f; padding: 10rpx; font-size: 40rpx; }
}

.json-section { 
	textarea { width: 100%; height: 600rpx; background: #1e1e1e; color: #b5cea8; padding: 30rpx; border-radius: 20rpx; font-family: 'Courier New', monospace; font-size: 24rpx; line-height: 1.5; box-sizing: border-box; }
	.help-tips { font-size: 22rpx; color: #999; margin-top: 16rpx; }
}

.footer { position: fixed; bottom: 0; left: 0; width: 100%; padding: 40rpx; background: rgba(255,255,255,0.95); box-sizing: border-box; border-top: 1px solid #eee; backdrop-filter: blur(10px);
	.submit-btn { background: #007aff; color: #fff; border-radius: 100rpx; height: 100rpx; line-height: 100rpx; font-size: 32rpx; font-weight: bold; border: none; }
	.db-info { text-align: center; font-size: 20rpx; color: #ccc; margin-top: 20rpx; }
}

.small-btn { font-size: 24rpx; background: #fff; border: 1px solid #ddd; color: #666; margin-top: 20rpx; }
</style>