const axios = require('axios');

const LOG_API_URL = 'http://4.224.186.213/evaluation-service/logs';
const AUTH_TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJNYXBDbGFpbXMiOnsiYXVkIjoiaHR0cDovLzIwLjI0NC41Ni4xNDQvZXZhbHVhdGlvbi1zZXJ2aWNlIiwiZW1haWwiOiJncmFqcHV0MThmZWJAZ21haWwuY29tIiwiZXhwIjoxNzgwNDc2ODA0LCJpYXQiOjE3ODA0NzU5MDQsImlzcyI6IkFmZm9yZCBNZWRpY2FsIFRlY2hub2xvZ2llcyBQcml2YXRlIExpbWl0ZWQiLCJqdGkiOiIxNzJkNjA2Ni0wNTZlLTQ3NzMtYjRjZC1hN2ExMWI3ZjVkOTMiLCJsb2NhbGUiOiJlbi1JTiIsIm5hbWUiOiJnYXV0YW0gcmFqcHV0Iiwic3ViIjoiNTlmMDZkNzQtZGY5ZS00OTk3LWFmMDAtZDRiY2E2NzliMGU2In0sImVtYWlsIjoiZ3JhanB1dDE4ZmViQGdtYWlsLmNvbSIsIm5hbWUiOiJnYXV0YW0gcmFqcHV0Iiwicm9sbE5vIjoiMjMzMDEwMyIsImFjY2Vzc0NvZGUiOiJud3dzS3giLCJjbGllbnRJRCI6IjU5ZjA2ZDc0LWRmOWUtNDk5Ny1hZjAwLWQ0YmNhNjc5YjBlNiIsImNsaWVudFNlY3JldCI6IkJqRmVXdFdxREFUQlVZbWsifQ.E07vSqussP-lmKd-kfwps1ikc2SxxQxKB02yExgGBpA';

async function Log(stack, level, package, message) {
  try {
    const payload = {
      stack,
      level,
      package,
      message,
    };

    const response = await axios.post(LOG_API_URL, payload, {
      headers: {
        Authorization: `Bearer ${AUTH_TOKEN}`,
        'Content-Type': 'application/json',
      },
    });

    return response.data;
  } catch (error) {
    console.log('Log API request failed:', error?.message || error);
    return null;
  }
}

module.exports = {
  Log,
};