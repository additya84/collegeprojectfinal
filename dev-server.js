const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const siteRoot = path.join(__dirname, "BCA-Hub", "BCA-Hub");
const port = Number(process.env.PORT) || 8000;
const mimeTypes = {
    ".css": "text/css; charset=utf-8",
    ".html": "text/html; charset=utf-8",
    ".ico": "image/x-icon",
    ".jpeg": "image/jpeg",
    ".jpg": "image/jpeg",
    ".js": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".pdf": "application/pdf",
    ".png": "image/png",
    ".svg": "image/svg+xml",
    ".webp": "image/webp"
};

const server = http.createServer((request, response) => {
    if (request.method !== "GET" && request.method !== "HEAD") {
        response.writeHead(405, { Allow: "GET, HEAD" });
        response.end("Method not allowed");
        return;
    }

    let requestPath;
    try {
        requestPath = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
    } catch {
        response.writeHead(400);
        response.end("Bad request");
        return;
    }

    const filePath = path.resolve(siteRoot, `.${requestPath}`);
    if (filePath !== siteRoot && !filePath.startsWith(`${siteRoot}${path.sep}`)) {
        response.writeHead(403);
        response.end("Forbidden");
        return;
    }

    fs.stat(filePath, (statError, stats) => {
        if (statError) {
            response.writeHead(404);
            response.end("Not found");
            return;
        }

        const targetPath = stats.isDirectory() ? path.join(filePath, "index.html") : filePath;
        fs.stat(targetPath, (targetError, targetStats) => {
            if (targetError || !targetStats.isFile()) {
                response.writeHead(404);
                response.end("Not found");
                return;
            }

            response.writeHead(200, {
                "Content-Length": targetStats.size,
                "Content-Type": mimeTypes[path.extname(targetPath).toLowerCase()] || "application/octet-stream"
            });

            if (request.method === "HEAD") {
                response.end();
                return;
            }

            fs.createReadStream(targetPath).pipe(response);
        });
    });
});

server.listen(port, "127.0.0.1", () => {
    console.log(`BCA Hub is running at http://localhost:${port}`);
    console.log(`Serving files from ${siteRoot}`);
});

server.on("error", (error) => {
    if (error.code === "EADDRINUSE") {
        console.error(`Port ${port} is already in use. Close the other server or set PORT to another port.`);
    } else {
        console.error(error.message);
    }
    process.exitCode = 1;
});
