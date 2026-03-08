import { showToast } from '../utils/dom.js';

const TUTORIAL_DATA = {
    'basic': [
        {
            title: '欢迎使用家庭收支记账',
            text: '这是一个现代、私密的家庭财务管理工具。在这里你可以轻松追踪每一份收入与支出:',
            media: '![欢迎](file:///d:/YOUXI/jizhang/doc/screenshots/welcome.png)'
        },
        {
            title: '账户与资产概览',
            text: '在“资产概览”页面，你可以看到所有储蓄账户和信用账户的实时结余。净资产 = 总储蓄 - 信用欠款',
            media: '![信用卡](file:///d:/YOUXI/jizhang/doc/screenshots/credit_logic.png)'
        }
    ],
    'credit': [
        {
            title: '信用账户逻辑',
            text: '信用账户（如信用卡、花呗）与普通账户不同。它们提供“额度”，当你记录支出时，账户余额会变负，代表你的欠款',
            media: '![信用卡](file:///d:/YOUXI/jizhang/doc/screenshots/credit_logic.png)'
        }
    ],
    'family': [
        {
            title: '受益人与共同支出',
            text: '记录支出时可以指定“受益人”。如果这项支出是全家共用的（如买菜、交电费），受益请选择“共同”',
            media: '![共同支出](file:///d:/YOUXI/jizhang/doc/screenshots/family_share.png)'
        }
    ]
};

let _currentTutorial = null;
let _tutorialStep = 0;

export const startTutorial = (topic) => {
    if (!TUTORIAL_DATA[topic]) return;
    _currentTutorial = TUTORIAL_DATA[topic];
    _tutorialStep = 0;

    const viewport = document.getElementById('tutorial-viewport');
    if (viewport) {
        viewport.hidden = false;
        renderTutorialStep();
    }
};

export const stopTutorial = () => {
    const viewport = document.getElementById('tutorial-viewport');
    if (viewport) viewport.hidden = true;
    _currentTutorial = null;
};

const renderTutorialStep = () => {
    if (!_currentTutorial) return;
    const step = _currentTutorial[_tutorialStep];

    document.getElementById('tutorial-title').textContent = `${_tutorialStep + 1}/${_currentTutorial.length} - ${step.title}`;

    const mediaBox = document.getElementById('tutorial-media-box');
    if (step.media && step.media.startsWith('![')) {
        const url = step.media.match(/\((.*?)\)/)[1];
        mediaBox.innerHTML = `<img src="${url}" alt="教程图片">`;
    } else {
        mediaBox.innerHTML = '<div style="padding:2rem;color:var(--text-muted)">暂无演示图</div>';
    }

    document.getElementById('tutorial-text-box').innerHTML = `<h4>${step.title}</h4><p>${step.text}</p>`;

    const prevBtn = document.getElementById('tutorial-prev-btn');
    const nextBtn = document.getElementById('tutorial-next-btn');

    prevBtn.disabled = _tutorialStep === 0;
    nextBtn.textContent = _tutorialStep === _currentTutorial.length - 1 ? '完成' : '下一步';

    prevBtn.onclick = () => {
        if (_tutorialStep > 0) {
            _tutorialStep--;
            renderTutorialStep();
        }
    };

    nextBtn.onclick = () => {
        if (_tutorialStep < _currentTutorial.length - 1) {
            _tutorialStep++;
            renderTutorialStep();
        } else {
            stopTutorial();
            showToast('恭喜！你已完成该项教学', 'success');
        }
    };
};
