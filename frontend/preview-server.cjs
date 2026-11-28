const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "dist");
const port = Number(process.env.PORT || 3000);
const MIME = { ".html":"text/html; charset=utf-8", ".js":"application/javascript; charset=utf-8", ".css":"text/css; charset=utf-8", ".json":"application/json; charset=utf-8", ".png":"image/png", ".jpg":"image/jpeg", ".jpeg":"image/jpeg", ".svg":"image/svg+xml", ".webp":"image/webp", ".woff2":"font/woff2", ".ttf":"font/ttf", ".ico":"image/x-icon", ".map":"application/json" };
http.createServer((req,res)=>{
  let url;
  try { url = decodeURIComponent(new URL(req.url,"http://localhost").pathname); } catch {res.writeHead(400);res.end("Invalid URL");return;}
  const file = path.resolve(root, "." + url);
  if (!file.startsWith(root + path.sep) && file !== root) {res.writeHead(403);res.end();return;}
  const resolved = fs.existsSync(file) && fs.statSync(file).isFile() ? file : path.join(root,"index.html");
  fs.readFile(resolved,(err,bytes)=>{
    if(err){res.writeHead(404);res.end("Not found");return;}
    res.setHeader("Content-Type",MIME[path.extname(resolved)] || "application/octet-stream");
    res.setHeader("Cache-Control",resolved.endsWith("index.html")?"no-cache":"public, max-age=3600");
    res.end(bytes);
  });
}).listen(port,"0.0.0.0",()=>console.log("Montse preview on port",port));
