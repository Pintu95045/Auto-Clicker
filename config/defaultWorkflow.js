const defaultWorkflow = {
  url: 'https://internal-testing.ierada.com/become-a-seller',
  phones: ['9068534102'],
  headless: false,
  steps: [
    {
      type: 'navigate',
      label: 'Open target page',
      url: 'https://internal-testing.ierada.com/become-a-seller',
    },
    {
      type: 'click',
      label: 'Click Forgot Password',
      selector: 'text=Forgot password?',
    },
    {
      type: 'fill',
      label: 'Enter phone number',
      selector: "input[placeholder='Enter email or 10-digit mobile number']",
      value: '{{phone}}',
    },
    {
      type: 'click',
      label: 'Send OTP',
      selector: 'text=Send OTP',
    },
    {
      type: 'wait',
      label: 'Wait before resend',
      seconds: 60,
    },
    {
      type: 'repeat',
      label: 'Resend OTP loop',
      count: 5,
      waitBetweenSeconds: 60,
      steps: [
        {
          type: 'click',
          label: 'Resend OTP',
          selector: 'text=Resend OTP',
        },
      ],
    },
  ],
};

module.exports = defaultWorkflow;
