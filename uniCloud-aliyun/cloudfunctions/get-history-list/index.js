'use strict';
const db = uniCloud.database();

exports.main = async (event, context) => {
	const { openid } = event;
	
	if (!openid) {
		return { code: 400, msg: 'OpenID is required' };
	}

	try {
		// --- 核心修改点：将 'history' 改为 'daily_summaries' ---
		const res = await db.collection('daily_summaries')
			.where({ openid: openid })
			.orderBy('date', 'desc') 
			.limit(50)               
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