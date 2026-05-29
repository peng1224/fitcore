// getExercises/index.js
'use strict';
const db = uniCloud.database();
const cmd = db.command;

exports.main = async (event, context) => {
	const { keyword, openid } = event;
	
	// 1. 构建模糊搜索条件：匹配名称 或 匹配分类
	let searchFilter = {
		name: new RegExp(keyword, 'i')
	};
	
	// 如果有搜索词，改为“或”逻辑
	if (keyword) {
		searchFilter = cmd.or([
			{ name: new RegExp(keyword, 'i') },
			{ category: new RegExp(keyword, 'i') }
		]);
	}

	try {
		// 2. 获取官方库数据
		const resOfficial = await db.collection('workout-exercises')
			.where(searchFilter)
			.get();

		// 3. 获取用户自定义数据
		// 注意：这里需要把 openid 条件和 搜索条件合并
		let customWhere = { openid: openid };
		if (keyword) {
			customWhere = cmd.and([
				{ openid: openid },
				searchFilter
			]);
		}
		
		const resCustom = await db.collection('custom-workout-exercises')
			.where(customWhere)
			.get();

		// 4. 合并并返回
		return {
			code: 200,
			data: [
				...resCustom.data.map(i => ({ ...i, isCustom: true })),
				...resOfficial.data.map(i => ({ ...i, isCustom: false }))
			]
		};
	} catch (e) {
		return { code: 500, msg: e.message };
	}
};