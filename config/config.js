module.exports={
url:'https://vendor.ierada.com/login',
phones:['9068534102'],
maxRetriesPerNumber:5,
selectors:{
forgotPassword:'text=Forgot password?',
phoneInput:"input[placeholder='Enter email or 10-digit mobile number']",
sendOtp:'text=Send OTP',
resendOtp:'text=Resend OTP'
},
timings:{waitAfterSendOtp:60000},
retry:{attempts:3,delay:2000},
browser:{headless:false}
};