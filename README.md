---
# Node.js Request Sender (Stress Testing Tool)

This project is a **multi-threaded request sender** written in Node.js.
It can simulate **millions of API requests** using the built-in `worker_threads` module, making it suitable for **load testing** or **stress testing APIs**.
---

## 📂 Project Structure

```
project-root/
│
├── index.js          # Main entry (spawns workers)
├── calc-batch.js     # Worker file (handles request batches)
├── sendRequest.js    # Request utility (handles headers/body)
└── README.md         # Documentation
```

---

## ⚙️ How It Works

1. `index.js` starts **multiple workers** using `worker_threads`.
2. Each worker executes `calc-batch.js`, which:

   - Splits the total request count into **batches**.
   - Calls `sendRequest.js` to actually send requests.

3. `sendRequest.js`:

   - Uses Node.js `http` module.
   - Supports **custom headers** (e.g., JWT token).
   - Supports **JSON body data** for `POST/PUT` requests.

---

## 📌 Example Setup

### 1. **index.js** (Main entry point)

```js
const { Worker } = require('worker_threads');
const { performance } = require('perf_hooks');

process.title = 'node-rs';

// ⚡ Configuration
const THREADS = 4; // Number of worker threads
const TOTAL_REQUESTS = 5_000_000; // Total requests across all workers
let completed = 0;

// Start workers
for (let i = 0; i < THREADS; i++) {
  const start = performance.now();

  const worker = new Worker('./calc-batch.js', {
    workerData: {
      count: TOTAL_REQUESTS / THREADS, // requests per worker
      hostname: 'localhost',
      port: 8090,
      path: '/login',
      method: 'POST',
      headers: { Authorization: 'Bearer <jwt-token>' }, // custom headers
      body: { username: 'admin', password: '1234' }, // JSON body
    },
  });

  const threadId = worker.threadId;
  console.log(`Worker ${threadId} started`);

  worker.on('exit', (code) => {
    console.log(`Worker ${threadId} exited.`);

    completed++;
    if (completed === THREADS) {
      console.log(`Time taken: ${(performance.now() - start) / 1000}s`);
    }

    if (code !== 0) {
      console.error(`Worker exited with code ${code}`);
    }
  });
}
```

---

### 2. **calc-batch.js** (Worker file)

```js
const { workerData } = require('worker_threads');
const sendRequest = require('./sendRequest');

// Send <count> requests in batches
async function sendBatchRequests(count) {
  const requestPromises = [];

  for (let i = 0; i < count; i++) {
    requestPromises.push(
      sendRequest(
        workerData.hostname,
        workerData.port,
        workerData.path,
        workerData.method,
        workerData.headers,
        workerData.body
      )
    );
  }

  try {
    await Promise.all(requestPromises);
  } catch (error) {
    console.error('Batch error:', error);
  }
}

(async () => {
  let requestsRemaining = workerData.count;
  const batchSize = 150; // requests per batch
  const batches = Math.ceil(workerData.count / batchSize);

  for (let i = 0; i < batches; i++) {
    const reqToSendBatch = Math.min(batchSize, requestsRemaining);
    await sendBatchRequests(reqToSendBatch);
    requestsRemaining -= reqToSendBatch;
  }
})();
```

---

### 3. **sendRequest.js** (Request utility)

```js
const http = require('http');

// Send one HTTP request
function sendRequest(hostname, port, path, method, headers = {}, body = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname,
      port,
      path,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...headers,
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

    req.on('error', (e) => reject(e));

    // Write JSON body if provided
    if (body) {
      req.write(JSON.stringify(body));
    }

    req.end();
  });
}

module.exports = sendRequest;
```

---

## 🔑 Usage

### 1. Install Node.js

Make sure you have **Node.js v14+** installed.

```bash
node -v
```

### 2. Run the script

```bash
node index.js
```

### 3. Example Configurations

#### GET request without headers/body

```js
method: "GET",
headers: {},
body: null
```

#### POST request with JWT + JSON body

```js
method: "POST",
headers: { Authorization: "Bearer <jwt-token>" },
body: { username: "test", password: "12345" }
```

---

## ⚡ Features

- **Multi-threaded**: Splits requests across workers.
- **Batching**: Prevents overwhelming your system by sending requests in chunks.
- **Headers Support**: Add custom headers (e.g., JWT, API keys).
- **Body Support**: Send JSON payloads for `POST/PUT`.
- **Performance Timing**: Measures total execution time.

---

## ⚠️ Notes & Best Practices

- **Do not test against production APIs** unless you have explicit permission (can be considered a DoS attack).
- Monitor your **CPU/RAM/network usage**; millions of requests can overwhelm your machine.
- Adjust `THREADS` and `batchSize` based on system capacity.

---

## ✅ Example: Login Stress Test

If your API has a `/login` endpoint that accepts `username` and `password`, you can test it like this:

```js
const worker = new Worker('./calc-batch.js', {
  workerData: {
    count: 10000, // send 10k requests
    hostname: 'localhost',
    port: 8090,
    path: '/login',
    method: 'POST',
    headers: { Authorization: 'Bearer my-secret-jwt' },
    body: { username: 'user1', password: 'pass123' },
  },
});
```

---

## 📊 Output Example

```
Worker 2 started
Worker 3 started
Worker 4 started
Worker 5 started
Worker 2 exited.
Worker 3 exited.
Worker 4 exited.
Worker 5 exited.
Time taken: 9.32s
```

---
