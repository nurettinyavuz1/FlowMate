#!/usr/bin/env node
/**
 * FlowMate Safari-Compatible Proxy Server
 * =========================================
 * Port 5175'te çalışır, tüm istekleri Express backend'e (port 4000) yönlendirir.
 * 
 * KRİTİK: Safari "localhost"u çözerken IPv6 (::1) adresini ÖNCELİKLİ dener.
 * Eğer sunucu sadece IPv4'te dinliyorsa Safari bağlanamaz ve
 * "Safari sayfayı açamıyor" hatası verir.
 * Bu sunucu hem IPv4 hem IPv6'da dinler — Safari dahil tüm tarayıcılarda çalışır.
 * 
 * Kullanım: node safari-proxy.js
 */

const http = require('http');
const net = require('net');

const PROXY_PORT = 5175;
const TARGET_HOST = '127.0.0.1';
const TARGET_PORT = 4000;

function handleRequest(clientReq, clientRes) {
    const options = {
        hostname: TARGET_HOST,
        port: TARGET_PORT,
        path: clientReq.url,
        method: clientReq.method,
        headers: {
            ...clientReq.headers,
            host: `${TARGET_HOST}:${TARGET_PORT}`
        }
    };

    const proxyReq = http.request(options, (proxyRes) => {
        // Helmet'ın upgrade-insecure-requests header'ını kaldır
        // Bu header Safari'de HTTP→HTTPS yönlendirme sorunlarına neden olur
        const headers = { ...proxyRes.headers };
        if (headers['content-security-policy']) {
            headers['content-security-policy'] = headers['content-security-policy']
                .replace(/;?\s*upgrade-insecure-requests\s*/g, '');
        }

        clientRes.writeHead(proxyRes.statusCode, headers);
        proxyRes.pipe(clientRes, { end: true });
    });

    proxyReq.on('error', (err) => {
        console.error(`❌ Proxy hatası: ${err.message}`);
        clientRes.writeHead(502, { 'Content-Type': 'application/json' });
        clientRes.end(JSON.stringify({ error: 'Backend bağlantı hatası', detail: err.message }));
    });

    clientReq.pipe(proxyReq, { end: true });
}

// IPv6 sunucu (Safari bunu kullanır — localhost → ::1)
const server6 = http.createServer(handleRequest);
// IPv4 sunucu (fallback — 127.0.0.1)
const server4 = http.createServer(handleRequest);

let started = 0;
function onReady() {
    started++;
    if (started === 2) {
        console.log(`
╔══════════════════════════════════════════════════╗
║  🚀 FlowMate Safari Proxy Server               ║
╠══════════════════════════════════════════════════╣
║                                                  ║
║  📱 Safari:  http://localhost:${PROXY_PORT}/             ║
║  🔧 Backend: http://${TARGET_HOST}:${TARGET_PORT}                  ║
║                                                  ║
║  ✅ IPv6 (::1) + IPv4 (127.0.0.1) aktif         ║
║  ✅ Safari localhost desteği                     ║
║  ✅ upgrade-insecure-requests kaldırıldı        ║
║                                                  ║
╚══════════════════════════════════════════════════╝
`);
    }
}

// IPv6'da dinle (Safari localhost için bunu dener ÖNCE)
server6.listen(PROXY_PORT, '::1', () => {
    console.log(`✅ IPv6 [::1]:${PROXY_PORT} dinleniyor`);
    onReady();
});

// IPv4'te de dinle (fallback)
server4.listen(PROXY_PORT, '127.0.0.1', () => {
    console.log(`✅ IPv4 127.0.0.1:${PROXY_PORT} dinleniyor`);
    onReady();
});

server6.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
        console.error(`❌ Port ${PROXY_PORT} IPv6'da zaten kullanımda!`);
        console.error(`   Çözüm: lsof -ti:${PROXY_PORT} | xargs kill -9`);
    } else {
        console.error(`❌ IPv6 sunucu hatası: ${err.message}`);
    }
});

server4.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
        console.error(`❌ Port ${PROXY_PORT} IPv4'te zaten kullanımda!`);
        console.error(`   Çözüm: lsof -ti:${PROXY_PORT} | xargs kill -9`);
    } else {
        console.error(`❌ IPv4 sunucu hatası: ${err.message}`);
    }
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\n⏹️  Sunucu kapatılıyor...');
    server6.close();
    server4.close();
    process.exit(0);
});
