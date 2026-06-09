const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors({
    origin: "*",
    credentials: true
}));

app.get('/test', (req, res) => res.send('ok'));

const server = app.listen(0, () => {
  const port = server.address().port;
  console.log(`Listening on ${port}`);
  
  const http = require('http');
  const req = http.request({
    port,
    path: '/test',
    method: 'OPTIONS',
    headers: {
      'Origin': 'http://localhost:5173',
      'Access-Control-Request-Method': 'GET',
      'Access-Control-Request-Headers': 'authorization'
    }
  }, (res) => {
    console.log('Status:', res.statusCode);
    console.log('Headers:', res.headers);
    server.close();
  });
  req.end();
});
