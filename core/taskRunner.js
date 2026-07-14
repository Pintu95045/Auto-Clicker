const {retry}=require('../utils/retry');const {log,error}=require('./logger');
async function processNumber(page,n,c){
await page.goto(c.url);
await page.click(c.selectors.forgotPassword);
await page.waitForSelector(c.selectors.phoneInput);
await page.fill(c.selectors.phoneInput,n);
await page.click(c.selectors.sendOtp);
log('OTP sent for '+n);
await page.waitForTimeout(c.timings.waitAfterSendOtp);
for(let i=1;i<=c.maxRetriesPerNumber;i++){
try{
await retry(async()=>{
await page.waitForSelector(c.selectors.resendOtp,{timeout:10000});
await page.click(c.selectors.resendOtp);
},c.retry.attempts,c.retry.delay);
log(`Resend ${i}/${c.maxRetriesPerNumber} for ${n}`);
await page.waitForTimeout(c.timings.waitAfterSendOtp);
}catch(e){error(e.message);}
}}
exports.startTask=async(page,c)=>{for(const n of c.phones){await processNumber(page,n,c);}log('Done');};