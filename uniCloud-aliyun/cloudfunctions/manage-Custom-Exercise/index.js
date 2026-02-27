'use strict';
const db = uniCloud.database();

exports.main = async (event, context) => {
	console.log('收到请求参数:', JSON.stringify(event)); // 增加详细日志
	
	const { action, exerciseId, exerciseData, openid } = event;
	// 关键修正：指向你原本跑通的集合名称
	const collection = db.collection('custom-workout-exercises'); 

	if (!openid) {
		return { code: 403, msg: '权限不足: 缺少openid' };
	}

	try {
		switch (action) {
			case 'add':
				// 添加时，显式标记 isCustom 方便前端识别
				const addRes = await collection.add({
					...exerciseData,
					openid: openid,
					isCustom: true,
					createTime: Date.now()
				});
				return { code: 200, msg: '添加成功', id: addRes.id };

			case 'update':
				if (!exerciseId) return { code: 400, msg: '缺少记录ID' };
				// 使用 doc().update 针对特定记录修改
				const updateRes = await collection.doc(exerciseId).update({
					...exerciseData,
					updateTime: Date.now()
				});
				return { code: 200, msg: '修改成功' };

			case 'delete':
				if (!exerciseId) return { code: 400, msg: '缺少记录ID' };
				// 物理删除
				await collection.doc(exerciseId).remove();
				return { code: 200, msg: '已删除' };

			default:
				return { code: 400, msg: '未知的操作类型' };
		}
	} catch (e) {
		console.error('数据库操作异常:', e);
		return { code: 500, msg: '操作失败', error: e.message };
	}
};