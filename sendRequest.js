const http = require('http');

// Send one request
function sendRequest(hostname, port, path, method, headers = {}, body = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: hostname,
      port: port,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json',
        ...headers, // merge custom headers
      },
    };

    const req = http.request(options, (res) => {
      const chunks = [];

      res.on('data', (chunk) => {
        chunks.push(chunk);
      });

      res.on('end', () => {
        resolve(Buffer.concat(chunks).toString());
      });
    });

    req.on('error', (e) => {
      reject(e);
    });

    req.end();
  });
}

module.exports = sendRequest;
