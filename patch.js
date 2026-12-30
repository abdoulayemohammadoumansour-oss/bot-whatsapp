const fs = require('fs');
let c = fs.readFileSync('index.js', 'utf8');
const target = /if \(qr\) \{[\s\S]*?qrcode\.generate\(qr, \{ small: true \}\);\s*\}/;
const replacement = `if (qr && !global.codeDemande) {
      global.codeDemande = true;
      const num = 'NUMERO_ICI';
      sock.requestPairingCode(num).then(code => {
        console.log('===================================');
        console.log('TON CODE APPAIRAGE : ' + code);
        console.log('===================================');
      }).catch(err => {
        console.log('Erreur pairing:', err.message);
        global.codeDemande = false;
      });
      setTimeout(() => { global.codeDemande = false; }, 55000);
    }`;
if (target.test(c)) {
  c = c.replace(target, replacement);
  fs.writeFileSync('index.js', c);
  console.log('OK ! index.js modifie.');
} else {
  console.log('ERREUR: bloc qr non trouve');
}
