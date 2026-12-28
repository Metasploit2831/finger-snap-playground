const http = require('http');
const fs = require('fs');
const path = require('path');
const root = __dirname;
const types = {'.html':'text/html','.css':'text/css','.js':'text/javascript','.png':'image/png','.wav':'audio/wav','.svg':'image/svg+xml'};
http.createServer((req,res)=>{
 const requested = decodeURIComponent(req.url.split('?')[0]);
 const target = path.resolve(root, '.' + (requested === '/' ? '/index.html' : requested));
 if (!target.startsWith(root + path.sep)) { res.writeHead(403); return res.end(); }
 fs.readFile(target,(err,data)=>{ if(err){res.writeHead(404); return res.end('Not found');} res.writeHead(200,{'Content-Type':types[path.extname(target)] || 'application/octet-stream','Cache-Control':'no-cache'});res.end(data);});
}).listen(Number(process.env.PORT)||5173,'0.0.0.0',()=>console.log('Finger Snap running at http://localhost:5173'));
