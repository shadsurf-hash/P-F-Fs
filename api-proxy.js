const http = require("http");
const fs = require("fs");
const path = require("path");
const { createProxyMiddleware } = require("http-proxy-middleware");

const PROXY_PORT = 8081;
const API_TARGET = "http://localhost:5000";
const METRO_TARGET = "http://localhost:8082";
const PID_FILE = path.join(__dirname, ".gateway.pid");

function killOldGateway() {
  try {
    if (fs.existsSync(PID_FILE)) {
      const oldPid = parseInt(fs.readFileSync(PID_FILE, "utf8").trim());
      if (oldPid && !isNaN(oldPid)) {
        try {
          process.kill(oldPid, 9);
          console.log(`[gateway] killed old process ${oldPid}`);
        } catch (e) {}
      }
      fs.unlinkSync(PID_FILE);
    }
  } catch (e) {}
}

killOldGateway();
fs.writeFileSync(PID_FILE, String(process.pid));

process.on("exit", () => {
  try { fs.unlinkSync(PID_FILE); } catch (e) {}
});

const apiProxy = createProxyMiddleware({
  target: API_TARGET,
  changeOrigin: true,
  onError: (err, req, res) => {
    console.error(`[gateway] API error: ${req.method} ${req.url} - ${err.message}`);
    if (res && !res.headersSent) {
      res.writeHead(502, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "API not ready" }));
    }
  },
});

const metroProxy = createProxyMiddleware({
  target: METRO_TARGET,
  changeOrigin: true,
  ws: true,
  onError: (err, req, res) => {
    if (res && !res.headersSent) {
      res.writeHead(502);
      res.end("Metro not ready");
    }
  },
});

const server = http.createServer((req, res) => {
  if (req.url && /^\/api(\/|$|\?)/.test(req.url)) {
    return apiProxy(req, res);
  }
  return metroProxy(req, res);
});

server.on("upgrade", (req, socket, head) => {
  metroProxy.upgrade(req, socket, head);
});

function startServer(retries) {
  server.listen(PROXY_PORT, "0.0.0.0", () => {
    console.log(`[gateway] port ${PROXY_PORT} -> API:${API_TARGET} | Metro:${METRO_TARGET}`);
  });

  server.on("error", (err) => {
    if (err.code === "EADDRINUSE" && retries > 0) {
      console.log(`[gateway] port ${PROXY_PORT} busy, killing and retrying...`);
      try {
        const { execSync } = require("child_process");
        execSync(`kill -9 $(ps aux | grep 'api-proxy' | grep -v grep | grep -v ${process.pid} | awk '{print $2}') 2>/dev/null`, { shell: true, stdio: "pipe" });
      } catch (e) {}
      setTimeout(() => {
        server.close();
        startServer(retries - 1);
      }, 2000);
    } else {
      console.error(`[gateway] Fatal: port ${PROXY_PORT} unavailable`);
      process.exit(1);
    }
  });
}

startServer(3);
