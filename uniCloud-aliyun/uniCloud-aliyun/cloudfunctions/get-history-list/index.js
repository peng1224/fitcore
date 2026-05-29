'use strict';
const db = uniCloud.database();

exports.main = async (event, context) => {
	const { openid } = event;
	
	if (!openid) {
		return { code: 400, msg: 'OpenID is required' };
	}

	try {
		// --- 统一查询 daily_summaries 集合 ---
		const res = await db.collection('daily_summaries')
			.where({ openid: openid })
			.orderBy('date', 'desc') 
			.limit(50) // 获取最近50条，确保日历有足够的数据点覆盖
			.get();

		return {
			code: 200,
			data: res.data,
			msg: 'success'
		};
	} catch (e) {
		return { code: 500, msg: e.message };
	}
};