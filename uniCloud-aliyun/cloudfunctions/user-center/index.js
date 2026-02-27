'use strict';
const db = uniCloud.database();
const COLLECTION_NAME = 'uni-id-users';

exports.main = async (event, context) => {
	let { action, userInfo, uid, openid, code } = event;
	const collection = db.collection(COLLECTION_NAME);
	const res = { success: false, data: null, msg: '' };

	// 配置信息
	const APPID = 'wx7c663447f1b80979'; 
	const SECRET = '5c29eda06fcc79dd1945227054931714';

	try {
		// 1. 登录逻辑：获取 openid
		if (action === 'upsertUser') {
			if (code) {
				const apiUrl = `https://api.weixin.qq.com/sns/jscode2session?appid=${APPID}&secret=${SECRET}&js_code=${code}&grant_type=authorization_code`;
				const wxRes = await uniCloud.httpclient.request(apiUrl, { dataType: 'json' });
				
				// 微信返回错误处理
				if (wxRes.data && wxRes.data.openid) {
					openid = wxRes.data.openid; 
				} else {
					console.error('微信返回错误：', wxRes.data);
					return { success: false, msg: '微信校验失败: ' + (wxRes.data.errmsg || 'AppSecret可能已重置') };
				}
			} else if (!openid) {
				return { success: false, msg: '缺少 code 或 openid' };
			}

			// 2. 数据库操作：根据 openid 读写
			const userQuery = await collection.where({ openid: openid }).get();
			
			if (userQuery.data.length === 0) {
				const newUser = {
					...userInfo,
					openid: openid,
					createdAt: Date.now(),
					lastLoginAt: Date.now(),
					metrics: { weight: 0, height: 0, age: 0, gender: '' },
					settings: { cloudBackup: true }
				};
				const addRes = await collection.add(newUser);
				res.success = true;
				res.data = { ...newUser, _id: addRes.id };
				res.msg = '新用户初始化成功';
			} else {
				const userData = userQuery.data[0];
				const updateData = {
					lastLoginAt: Date.now(),
					nickName: userInfo.nickName || userData.nickName,
					avatarUrl: userInfo.avatarUrl || userData.avatarUrl
				};
				await collection.doc(userData._id).update(updateData);
				res.success = true;
				res.data = { ...userData, ...updateData };
				res.msg = '用户状态已同步';
			}
			return res;
		}

		// 3. 更新资料逻辑
		if (action === 'updateProfile') {
			if (!uid) throw new Error('缺少 UID');
			await collection.doc(uid).update({
				...userInfo,
				updatedAt: Date.now()
			});
			return { success: true, msg: '同步成功' };
		}

		return { success: false, msg: '未匹配到 Action' };
	} catch (e) {
		console.error('云函数异常：', e);
		return { success: false, msg: e.message };
	}
};