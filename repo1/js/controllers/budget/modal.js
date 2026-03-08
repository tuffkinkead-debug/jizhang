export const showBudgetModal = (options) => {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay active';
    overlay.style.cssText = 'z-index: 99999 !important; display: flex; position: fixed; inset: 0; background: rgba(0,0,0,0.5); align-items: center; justify-content: center; backdrop-filter: blur(4px); opacity: 1; visibility: visible;';
    
    // Some simple animations
    overlay.innerHTML = `
        <div class="modal-content rq-modal-content" style="max-width: ${options.width || '400px'}; animation: scaleIn 0.2s ease-out;">
            <style>
                @keyframes scaleIn { from { transform: scale(0.95); opacity: 0; } to { transform: scale(1); opacity: 1; } }
                @keyframes fadeOut { from { opacity: 1; } to { opacity: 0; } }
            </style>
            <div class="modal-header">
                <div>
                    <h3 class="panel-title" style="margin:0;"><i class="fa-solid ${options.icon || 'fa-info-circle'}" style="color:${options.iconColor || 'var(--primary-color)'}"></i> <span id="dashboard-modal-title">${options.title}</span></h3>
                </div>
                <button class="btn btn--icon btn-close"><i class="fa-solid fa-xmark"></i></button>
            </div>
            <div class="modal-body" style="font-size: 0.95rem; line-height: 1.6; color: var(--text-color); max-height: 60vh; overflow-y: auto;">
                ${options.content}
            </div>
            ${options.showActions !== false ? `
            <div style="padding: 1rem 1.5rem; display:flex; justify-content:flex-end; gap:0.5rem;">
                ${options.onCancel !== undefined ? `<button class="btn btn--secondary btn-cancel" style="border-radius:2rem; padding: 0.5rem 1.25rem;">${options.cancelText || '取消'}</button>` : ''}
                <button class="btn btn--primary btn-ok" style="border-radius:2rem; padding: 0.5rem 1.25rem;">${options.okText || '确定'}</button>
            </div>
            ` : ''}
        </div>
    `;
    
    document.body.appendChild(overlay);

    const close = () => {
        overlay.style.animation = 'fadeOut 0.2s ease-out forwards';
        overlay.querySelector('.modal-content').style.animation = 'fadeOut 0.2s ease-out forwards';
        setTimeout(() => overlay.remove(), 200);
    };

    overlay.querySelector('.btn-close')?.addEventListener('click', close);
    
    if (options.onCancel !== undefined) {
        overlay.querySelector('.btn-cancel')?.addEventListener('click', () => {
            options.onCancel();
            close();
        });
    }

    if (options.showActions !== false) {
        overlay.querySelector('.btn-ok')?.addEventListener('click', () => {
            if (options.onOk) options.onOk();
            close();
        });
    }
};
