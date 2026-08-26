const fs = require('fs');
const path = require('path');

const iconsDir = path.join(__dirname, '..', 'client', 'public', 'icons');
if (!fs.existsSync(iconsDir)) {
  fs.mkdirSync(iconsDir, { recursive: true });
}

function makeSvg(size) {
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 100 100">',
    '  <rect width="100" height="100" rx="22" fill="#16a34a"/>',
    '  <text x="50" y="68" font-size="55" text-anchor="middle" font-family="Arial,sans-serif" fill="white">\u20B9</text>',
    '</svg>'
  ].join('\n');
}

fs.writeFileSync(path.join(iconsDir, 'icon-192.svg'), makeSvg(192));
fs.writeFileSync(path.join(iconsDir, 'icon-512.svg'), makeSvg(512));

// Also write PNG-compatible fallback: copy SVG as PNG name for browsers that accept SVG in <link>
fs.copyFileSync(path.join(iconsDir, 'icon-192.svg'), path.join(iconsDir, 'icon-192.png'));
fs.copyFileSync(path.join(iconsDir, 'icon-512.svg'), path.join(iconsDir, 'icon-512.png'));

console.log('Icons created at:', iconsDir);
console.log(fs.readdirSync(iconsDir));
