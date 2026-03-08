const fs = require('fs');
let code = fs.readFileSync('js/app.js', 'utf8');

const targetStr = `    const closeRqDetail = () => {\r
        const modal = document.getElementById('rq-detail-modal');\r
        if (modal) {\r
            modal.hidden = true;\r
            document.body.style.overflow = '';\r
        }\r
    };\r\n\r\n`;

const targetStr2 = `    const closeRqDetail = () => {\n        const modal = document.getElementById('rq-detail-modal');\n        if (modal) {\n            modal.hidden = true;\n            document.body.style.overflow = '';\n        }\n    };\n\n`;

code = code.replace(targetStr, '');
code = code.replace(targetStr2, '');

fs.writeFileSync('js/app.js', code, 'utf8');
console.log('Duplicate function removed.');
