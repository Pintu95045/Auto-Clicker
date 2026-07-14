exports.log=(m)=>console.log(`[${new Date().toISOString()}] ${m}`);
exports.error=(m)=>console.error(`[ERROR ${new Date().toISOString()}] ${m}`);