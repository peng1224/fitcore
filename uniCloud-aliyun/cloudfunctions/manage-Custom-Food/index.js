'use strict';
const db = uniCloud.database();

exports.main = async (event, context) => {
	const { 
		action, 
		id, 
		openid, 
		name, 
		icon, 
		kcal, 
		protein, 
		carbs, 
		fat, 
		giValue, 
		altUnits 
	} = event;

	const realOpenid = openid || context.OPENID;

	try {
		// --- 分支：删除操作 ---
		if (action === 'delete') {
			if (!id) return { code: 400, msg: '缺少删除目标的 ID' };
			
			// 执行删除（带上 openid 确保只能删除自己的）
			const res = await db.collection('custom-food-db').where({
				_id: id,
				openid: realOpenid
			}).remove();

			if (res.deleted === 0) {
				return { code: 403, msg: '无权删除或记录已不存在' };
			}
			return { code: 0, msg: '已成功删除' };
		}

		// --- 以下是 新增/修改 的逻辑 ---
		// 校验放在这里，这样删除操作就不会被拦截了
		if (!name || kcal === undefined) {
			return { code: 400, msg: '参数不完整：名称和热量为必填项' };
		}

		const foodData = {
			openid: realOpenid,
			name: name,
			icon: icon || '🍲',
			kcal: parseFloat(kcal),
			protein: protein ? parseFloat(protein) : 0,
			carbs: carbs ? parseFloat(carbs) : 0,
			fat: fat ? parseFloat(fat) : 0,
			giValue: giValue ? parseInt(giValue) : null,
			altUnits: altUnits || [],
			is_custom: true,
			update_time: Date.now()
		};

		// --- 分支：修改操作 ---
		if (action === 'update' || id) {
			const checkRes = await db.collection('custom-food-db').where({
				_id: id,
				openid: realOpenid
			}).count();

			if (checkRes.total === 0) return { code: 403, msg: '无权修改或记录不存在' };

			await db.collection('custom-food-db').doc(id).update(foodData);
			return { code: 0, msg: '资料修改成功' };
		} 
		
		// --- 分支：新增操作 ---
		else {
			foodData.create_time = Date.now();
			const res = await db.collection('custom-food-db').add(foodData);
			return { code: 0, id: res.id, msg: '自定义食物已入库' };
		}

	} catch (e) {
		return { code: 500, msg: '系统错误: ' + e.message };
	}
};