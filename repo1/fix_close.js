const fs = require('fs');
let code = fs.readFileSync('js/app.js', 'utf8');

const replacementText = `modal.hidden = false;\n        modal.classList.add('active');\n        document.body.style.overflow = 'hidden';\n    };\n\n    const closeRqDetail = () => {\n        const modal = document.getElementById('rq-detail-modal');\n        if (modal) {\n            modal.hidden = true;\n            modal.classList.remove('active');\n            document.body.style.overflow = '';\n        }\n    };`;

code = code.replace(/modal\.hidden = false;\s*\/\/\s*阻止背景滚动\s*document\.body\.style\.overflow = 'hidden';\s*\};/, replacementText);

code = code.replace('stopTutorial, openRqDetail\r\n    };', 'stopTutorial, openRqDetail, closeRqDetail\r\n    };');
code = code.replace('stopTutorial, openRqDetail\n    };', 'stopTutorial, openRqDetail, closeRqDetail\n    };');

fs.writeFileSync('js/app.js', code, 'utf8');
console.log('Fixed app.js popup close handler');
