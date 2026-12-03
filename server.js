const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;
const HOST = '0.0.0.0';
const APK_FILENAME = 'RIAK_LUDO_ROYAL_EDITION.apk';
const APK_PATH = path.join(__dirname, APK_FILENAME);

app.get([`/${APK_FILENAME}`, '/download/apk'], (req, res) => {
  if (!fs.existsSync(APK_PATH)) {
    return res.status(404).type('text/plain').send('APK file not built yet.');
  }
  res.setHeader('Content-Type', 'application/vnd.android.package-archive');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  return res.download(APK_PATH, APK_FILENAME);
});

app.get(['/apk', '/download'], (req, res) => {
  const exists = fs.existsSync(APK_PATH);
  const sizeMb = exists ? (fs.statSync(APK_PATH).size / (1024 * 1024)).toFixed(1) : '0';
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.type('html').send(`<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>تنزيل تطبيق RIAK LUDO – ROYAL EDITION (APK)</title>
<style>
*{box-sizing:border-box}
body{margin:0;min-height:100dvh;display:flex;align-items:center;justify-content:center;padding:20px;background:radial-gradient(circle at 50% 35%,#132d22,#05090d 70%);color:#f3e7c8;font-family:system-ui,-apple-system,"Segoe UI",Arial,sans-serif;text-align:center}
.card{max-width:440px;width:100%;padding:26px 22px;border-radius:20px;border:1.5px solid #e2b659;background:linear-gradient(155deg,#0d1f18ee,#060b0ff5);box-shadow:0 20px 50px rgba(0,0,0,.75)}
.icon{width:96px;height:96px;border-radius:22px;border:2px solid #f0cb70;box-shadow:0 8px 24px rgba(0,0,0,.6)}
h1{margin:14px 0 6px;font-size:22px;color:#ffe69c}
.meta{margin:0 0 18px;font-size:13.5px;color:#cbbd9e;line-height:1.6}
.btn{display:block;width:100%;padding:14px 18px;border-radius:14px;background:linear-gradient(145deg,#ffe99f,#c99532);color:#1d1304;font-weight:800;font-size:16px;text-decoration:none;border:1.5px solid #fff2bd;box-shadow:0 8px 20px rgba(215,168,70,.28)}
.sub{display:inline-block;margin-top:14px;color:#d8c493;font-size:13.5px;text-decoration:underline}
</style>
</head>
<body>
<main class="card">
  <img class="icon" src="/assets/icons/icon-192.png" alt="RIAK LUDO">
  <h1>RIAK LUDO – ROYAL EDITION</h1>
  <p class="meta">تطبيق أندرويد رسمي جاهز للتثبيت والعمل دون إنترنت<br>الإصدار 1.4.0 · الحجم ${sizeMb} MB · الحزمة com.riak.ludo</p>
  ${exists
    ? `<button id="dlBtn" type="button" class="btn" style="cursor:pointer">تنزيل ملف APK الآن (${sizeMb} MB)</button><p id="dlStatus" class="meta" style="margin-top:12px;margin-bottom:0;color:#ffe49a"></p>
<script>
(function(){
  var btn=document.getElementById('dlBtn'),st=document.getElementById('dlStatus');
  btn.addEventListener('click',async function(){
    btn.disabled=true;st.textContent='جاري سحب ملف APK الموقّع...';
    try{
      var res=await fetch('/${APK_FILENAME}?t='+Date.now(),{credentials:'include',cache:'no-store'});
      if(!res.ok)throw new Error('HTTP '+res.status);
      var ct=(res.headers.get('content-type')||'').toLowerCase();
      if(ct.indexOf('text/html')!==-1)throw new Error('AUTH_HTML');
      var total=Number(res.headers.get('content-length')||0),chunks=[],rec=0;
      if(res.body&&res.body.getReader){
        var r=res.body.getReader();
        while(true){var p=await r.read();if(p.done)break;chunks.push(p.value);rec+=p.value.byteLength;if(total>0)st.textContent='جاري التنزيل: '+Math.min(100,Math.round(rec*100/total))+'%';}
      }else{var ab=await res.arrayBuffer();chunks.push(new Uint8Array(ab));rec=ab.byteLength;}
      if(!chunks.length||rec<1000000||chunks[0][0]!==0x50||chunks[0][1]!==0x4b)throw new Error('BAD_APK');
      var u=URL.createObjectURL(new Blob(chunks,{type:'application/vnd.android.package-archive'}));
      var a=document.createElement('a');a.href=u;a.download='${APK_FILENAME}';document.body.appendChild(a);a.click();document.body.removeChild(a);
      setTimeout(function(){URL.revokeObjectURL(u);},60000);
      st.textContent='تم حفظ الملف بنجاح ('+(rec/1048576).toFixed(1)+' MB) — افتحه الآن للتثبيت.';
    }catch(e){st.textContent='تعذّر التنزيل؛ تأكد من فتح الصفحة في نفس متصفح Google AI Studio.';}finally{btn.disabled=false;}
  });
})();
</script>`
    : `<p class="meta">ملف APK غير متوفر حالياً.</p>`}
  <a class="sub" href="/">العودة إلى اللعبة</a>
</main>
</body>
</html>`);
});

app.use(express.static(__dirname, {
  index: 'index.html',
  setHeaders(res, filePath) {
    if (filePath.endsWith('.webmanifest')) {
      res.setHeader('Content-Type', 'application/manifest+json');
    } else if (filePath.endsWith('.m4a')) {
      res.setHeader('Content-Type', 'audio/mp4');
    } else if (filePath.endsWith('.mp3')) {
      res.setHeader('Content-Type', 'audio/mpeg');
    } else if (filePath.endsWith('.apk')) {
      res.setHeader('Content-Type', 'application/vnd.android.package-archive');
      res.setHeader('Content-Disposition', `attachment; filename="${path.basename(filePath)}"`);
    } else if (filePath.endsWith('.html') || filePath.endsWith('.js')) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    }
  }
}));

app.use((req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`RIAK LUDO server listening on http://${HOST}:${PORT}`);
});
