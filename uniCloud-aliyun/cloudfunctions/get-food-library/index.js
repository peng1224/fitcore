'use strict';
const db = uniCloud.database();

exports.main = async (event, context) => {
    // 接收前端传来的真实 openid
    const openid = event.openid; 
    const search = event.search || '';

    try {
        // 1. 获取系统食物库 (food-db) —— 所有人可见
        let systemQuery = db.collection('food-db');
        if (search) {
            systemQuery = systemQuery.where({
                name: new RegExp(search, 'i')
            });
        }
        const resSystem = await systemQuery.limit(500).get();
        const systemList = resSystem.data.map(item => ({
            ...item,
            is_custom: false
        }));

        // 2. 获取该用户的自定义食物库 (custom-food-db)
        let customList = [];
        if (openid) { // 只有传入了有效的 openid 才去查自定义库
            let customQuery = db.collection('custom-food-db').where({
                openid: openid
            });
            if (search) {
                customQuery = customQuery.where({
                    name: new RegExp(search, 'i')
                });
            }
            const resCustom = await customQuery.limit(100).get();
            customList = resCustom.data.map(item => ({
                ...item,
                is_custom: true
            }));
        }

        // 3. 合并数据：自定义优先显示
        const finalData = [...customList, ...systemList];

        return {
            code: 0,
            msg: '获取成功',
            data: finalData
        };
    } catch (e) {
        return {
            code: 500,
            msg: '数据库查询失败：' + e.message,
            data: []
        };
    }
};