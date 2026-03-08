export const appState = {
    currentPage: 'dashboard',
    currentMonth: '',
    selectedDates: new Set(),
    isCalendarDragging: false,
    calendarDragAction: 'add'
};

export const updatePageSubtitle = () => {
    const now = new Date();
    const subtitle = `${now.getFullYear()}年${now.getMonth() + 1}月`;
    const el = document.getElementById('page-subtitle');
    if (el) el.textContent = subtitle;
};

export const toggleLayout = (id, isShow, isRequiredIdList = []) => {
    const el = document.getElementById(id);
    if (el) {
        el.hidden = !isShow;
        isRequiredIdList.forEach(inputId => {
            const inputEl = document.getElementById(inputId);
            if (inputEl) inputEl.required = isShow;
        });
    }
};
