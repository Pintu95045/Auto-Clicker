const config=require('./config/config');
const {launchBrowser}=require('./core/browser');
const {startTask}=require('./core/taskRunner');
(async()=>{const {page}=await launchBrowser(config);await startTask(page,config);})();