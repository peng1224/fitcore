'use strict';
const db = uniCloud.database();

exports.main = async (event, context) => {
	// 1. 直接从 event 中接收前端传过来的 openid
	const {
		openid,
		date,
		metrics,
		summary,
		details
	} = event;

	// 基础校验
	if (!openid) {
		return { code: 403, msg: '缺失openid' };
	}
	if (!date) {
		return { code: 400, msg: '缺失日期参数' };
	}

	try {
		// 2. 检查数据库中是否已存在该用户当天的记录
		const checkRes = await db.collection('daily_summaries')
			.where({
				openid: openid,
				date: date
			})
			.get();

		const recordData = {
			openid: openid,
			date: date,
			metrics: metrics, // 这里存入的是上传那一刻的 metrics (包含体重等)
			summary: summary,
			details: details,
			updatedAt: Date.now() // 记录更新时间
		};

		if (checkRes.data.length > 0) {
			// 更新已有记录
			await db.collection('daily_summaries').doc(checkRes.data[0]._id).update(recordData);
			return { code: 200, msg: '更新历史成功', type: 'update' };
		} else {
			// 新增记录
			recordData.createdAt = Date.now();
			await db.collection('daily_summaries').add(recordData);
			return { code: 200, msg: '新增历史成功', type: 'add' };
		}
		
	} catch (e) {
		return { code: 500, msg: '服务器错误', error: e };
	}
};