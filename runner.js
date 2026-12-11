const https = require('https');
const http = require('http'); // ONGEZO: Seva ya web kwa ajili ya batani

const WORKER_URL = 'https://takeprofit.simotizi255.workers.dev/trigger'; 

// ==== ONGEZO JIPYA: Kiungo cha pili cha takeprofit ====
const TAKEPROFIT_URL = 'https://takeprofit.simotizi255.workers.dev';
let takeprofitEnabled = false; // imezima kwa default (haikimbizi ukurasa unafunguliwa mara ya kwanza)

function executeTakeProfitWorker() {
    if (!takeprofitEnabled) return;

    const options = {
        headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) NodeJS-Runner'
        }
    };

    https.get(TAKEPROFIT_URL, options, (res) => {
        let body = '';

        res.on('data', (chunk) => {
            body += chunk;
        });

        res.on('end', () => {
            const timestamp = new Date().toLocaleTimeString();
            if (res.statusCode === 200) {
                console.log(`[${timestamp}] TakeProfit Worker imekimbizwa kwa mafanikio.`);
            } else {
                console.error(`[${timestamp}] Hitilafu TakeProfit: HTTP Status ${res.statusCode} - Jibu: ${body}`);
            }
        });
    }).on('error', (error) => {
        console.error(`[${new Date().toLocaleTimeString()}] Ombi la TakeProfit limeshindwa:`, error.message);
    });
}

// ONGEZO JIPYA: Seva ya web kuonyesha batani
const PORT = process.env.PORT || 3000;
http.createServer((req, res) => {
    if (req.url === '/toggle' && req.method === 'POST') {
        takeprofitEnabled = !takeprofitEnabled;
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ status: takeprofitEnabled }));
        return;
    }

    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>TakeProfit Control</title>
            <meta name="viewport" content="width=device-width, initial-scale=1">
            <style>
                body { font-family: Arial, sans-serif; text-align: center; padding: 50px; background-color: #f4f4f9; }
                h1 { color: #333; }
                .btn {
                    padding: 15px 40px; font-size: 20px; border: none; border-radius: 8px;
                    cursor: pointer; color: white; font-weight: bold; transition: 0.3s;
                }
                .on { background-color: #28a745; }
                .on:hover { background-color: #218838; }
                .off { background-color: #dc3545; }
                .off:hover { background-color: #c82333; }
                #status { margin-top: 20px; font-size: 18px; font-weight: bold; }
            </style>
        </head>
        <body>
            <h1>TakeProfit Worker Control</h1>
            <button id="toggleBtn" class="btn ${takeprofitEnabled ? 'on' : 'off'}">
                ${takeprofitEnabled ? 'ZIMA (OFF)' : 'WASHA (ON)'}
            </button>
            <div id="status">Hali: ${takeprofitEnabled ? 'IMEKWASHA' : 'IMEZIMWA'}</div>

            <script>
                document.getElementById('toggleBtn').addEventListener('click', async () => {
                    const btn = document.getElementById('toggleBtn');
                    const statusDiv = document.getElementById('status');
                    
                    const response = await fetch('/toggle', { method: 'POST' });
                    const data = await response.json();
                    
                    if (data.status) {
                        btn.className = 'btn on';
                        btn.innerText = 'ZIMA (OFF)';
                        statusDiv.innerText = 'Hali: IMEKWASHA';
                        statusDiv.style.color = '#28a745';
                    } else {
                        btn.className = 'btn off';
                        btn.innerText = 'WASHA (ON)';
                        statusDiv.innerText = 'Hali: IMEZIMWA';
                        statusDiv.style.color = '#dc3545';
                    }
                });
            </script>
        </body>
        </html>
    `);
}).listen(PORT, () => {
    console.log(`Seva ya Web imeanza kwenye port ${PORT}. Fungua kiungo cha Space yako kwenye browser kuona batani.`);
});
// ==== MWISHO WA ONGEZO JIPYA ====

function executeCloudflareWorker() {
    // Kuongeza options na User-Agent ili kuepuka kuzuiwa na Cloudflare (426 Upgrade Required)
    const options = {
        headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) NodeJS-Runner'
        }
    };

    https.get(WORKER_URL, options, (res) => {
        let body = '';

        res.on('data', (chunk) => {
            body += chunk;
        });

        res.on('end', () => {
            const timestamp = new Date().toLocaleTimeString();
            if (res.statusCode === 200) {
                console.log(`[${timestamp}] Cloudflare Worker imekimbizwa kwa mafanikio.`);
            } else {
                console.error(`[${timestamp}] Hitilafu: HTTP Status ${res.statusCode} - Jibu: ${body}`);
            }
        });
    }).on('error', (error) => {
        console.error(`[${new Date().toLocaleTimeString()}] Ombi limeshindwa:`, error.message);
    });
}

console.log("Kuanzisha Cloudflare Worker Runner kwenye HostKB Cloud...");

// 1. Kimbiza mara moja wakati wa kuanza
executeCloudflareWorker();

// 2. Kimbiza kila baada ya sekunde 3 (kama ilivyo kwenye kodi yako ya chini)
setInterval(executeCloudflareWorker, 3000);

// 3. Kimbiza TakeProfit kila sekunde (itaanza tu ikiwa imewashwa)
setInterval(executeTakeProfitWorker, 1000);