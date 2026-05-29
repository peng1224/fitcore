'use strict';
const db = uniCloud.database();
exports.main = async (event, context) => {
	// event 就是前端传过来的数据包
	// 使用云函数写入数据库，会跳过 Schema 验证
	return await db.collection('food-db').add(event);
};