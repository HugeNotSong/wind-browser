// Wind Browser Application
// 全局状态
let currentPath = '';
let currentFiles = [];
let audioPlaylist = [];
let currentAudioIndex = -1;
let isPlaying = false;
let pdfDoc = null;
let pdfPageNum = 1;
let pdfScale = 1.0;
let currentUser = null;
let selectedAvatarColor = '#667eea';

// DOM 元素
const loginOverlay = document.getElementById('loginOverlay');
const mainApp = document.getElementById('mainApp');
const loginForm = document.getElementById('loginForm');
const loginError = document.getElementById('loginError');
const loginUsername = document.getElementById('loginUsername');
const loginPassword = document.getElementById('loginPassword');

const fileList = document.getElementById('fileList');
const breadcrumb = document.getElementById('breadcrumb');
const searchInput = document.getElementById('searchInput');
const loadingState = document.getElementById('loadingState');
const emptyState = document.getElementById('emptyState');
const backBtn = document.getElementById('backBtn');
const refreshBtn = document.getElementById('refreshBtn');
const serverInfoBtn = document.getElementById('serverInfoBtn');

const userAvatarBtn = document.getElementById('userAvatarBtn');
const userDropdown = document.getElementById('userDropdown');
const userAvatar = document.getElementById('userAvatar');
const dropdownUsername = document.getElementById('dropdownUsername');

const userSettingsModal = document.getElementById('userSettingsModal');
const settingsAvatar = document.getElementById('settingsAvatar');
const settingsForm = document.getElementById('settingsForm');
const settingsError = document.getElementById('settingsError');
const settingsSuccess = document.getElementById('settingsSuccess');

// 音频播放器元素
const audioPlayer = document.getElementById('audioPlayer');
const mediaPlayerBar = document.getElementById('mediaPlayerBar');
const playerFileName = document.getElementById('playerFileName');
const playerPlayPause = document.getElementById('playerPlayPause');
const playerPrev = document.getElementById('playerPrev');
const playerNext = document.getElementById('playerNext');
const playerClose = document.getElementById('playerClose');

// 模态框元素
const videoModal = document.getElementById('videoModal');
const videoPlayer = document.getElementById('videoPlayer');
const videoTitle = document.getElementById('videoTitle');

const pdfModal = document.getElementById('pdfModal');
const pdfCanvas = document.getElementById('pdfCanvas');
const pdfTitle = document.getElementById('pdfTitle');
const pdfPageNumEl = document.getElementById('pdfPageNum');

const textModal = document.getElementById('textModal');
const textTitle = document.getElementById('textTitle');
const textContent = document.getElementById('textContent');

const imageModal = document.getElementById('imageModal');
const imagePreview = document.getElementById('imagePreview');

const serverInfoModal = document.getElementById('serverInfoModal');

const contextMenu = document.getElementById('contextMenu');

// 文件图标映射
const fileIcons = {
    folder: 'fa-folder',
    audio: 'fa-music',
    video: 'fa-film',
    image: 'fa-image',
    document: 'fa-file-alt',
    code: 'fa-code',
    other: 'fa-file'
};

// 初始化
document.addEventListener('DOMContentLoaded', async () => {
    await checkAuth();
    setupEventListeners();
    setupAudioPlayer();
    setupPdfViewer();
});

// 检查登录状态
async function checkAuth() {
    try {
        const response = await fetch('/api/check-auth');
        const data = await response.json();
        
        if (data.authenticated) {
            currentUser = data.user;
            updateUserUI();
            showMainApp();
            loadFiles('');
        } else {
            showLogin();
        }
    } catch (error) {
        console.error('检查登录状态失败:', error);
        showLogin();
    }
}

// 显示登录界面
function showLogin() {
    loginOverlay.classList.remove('hidden');
    mainApp.classList.add('hidden');
    loginUsername.value = '';
    loginPassword.value = '';
    loginError.classList.add('hidden');
}

// 显示主应用程序
function showMainApp() {
    loginOverlay.classList.add('hidden');
    mainApp.classList.remove('hidden');
}

// 更新用户界面界面
function updateUserUI() {
    if (currentUser) {
        dropdownUsername.textContent = currentUser.username;
        updateAvatar(userAvatar, currentUser.avatar);
    }
}

// 更新头像颜色
function updateAvatar(element, color) {
    if (color) {
        element.style.background = color;
    } else {
        element.style.background = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
    }
}

// 切换密码可见性
function togglePassword() {
    const input = document.getElementById('loginPassword');
    const icon = input.nextElementSibling.querySelector('i');
    
    if (input.type === 'password') {
        input.type = 'text';
        icon.className = 'fas fa-eye-slash';
    } else {
        input.type = 'password';
        icon.className = 'fas fa-eye';
    }
}

// 登录功能
async function login(username, password) {
    try {
        const response = await fetch('/api/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ username, password })
        });
        
        const data = await response.json();
        
        if (response.ok && data.success) {
            currentUser = data.user;
            updateUserUI();
            showMainApp();
            loadFiles('');
        } else {
            loginError.textContent = data.error || '登录失败';
            loginError.classList.remove('hidden');
        }
    } catch (error) {
        loginError.textContent = '网络错误，请重试';
        loginError.classList.remove('hidden');
        console.error('登录失败:', error);
    }
}

// 登出功能
async function logout() {
    try {
        await fetch('/api/logout', {
            method: 'POST'
        });
    } catch (error) {
        console.error('登出失败:', error);
    }
    
    currentUser = null;
    showLogin();
    userDropdown.classList.add('hidden');
}

// 打开用户设置界面
async function openUserSettings() {
    userDropdown.classList.add('hidden');
    
    try {
        const response = await fetch('/api/user');
        const data = await response.json();
        
        currentUser = data;
        selectedAvatarColor = data.avatar || '#667eea';
        
        updateAvatar(settingsAvatar, selectedAvatarColor);
        document.getElementById('settingsUsername').value = '';
        document.getElementById('settingsCurrentPassword').value = '';
        document.getElementById('settingsNewPassword').value = '';
        
        settingsError.classList.add('hidden');
        settingsSuccess.classList.add('hidden');
        
        updateColorPickerSelection();
        
        userSettingsModal.classList.remove('hidden');
    } catch (error) {
        console.error('获取用户信息失败:', error);
    }
}

// 关闭用户设置界面
function closeUserSettings() {
    userSettingsModal.classList.add('hidden');
}

// 设置头像颜色
function setAvatarColor(color) {
    selectedAvatarColor = color;
    updateAvatar(settingsAvatar, selectedAvatarColor);
    updateColorPickerSelection();
}

// 更新颜色选择器的选中状态
function updateColorPickerSelection() {
    const colorOptions = document.querySelectorAll('.color-option');
    colorOptions.forEach(option => {
        if (option.style.background === selectedAvatarColor) {
            option.classList.add('selected');
        } else {
            option.classList.remove('selected');
        }
    });
}

// 保存用户设置
async function saveUserSettings(e) {
    e.preventDefault();
    
    const username = document.getElementById('settingsUsername').value;
    const currentPassword = document.getElementById('settingsCurrentPassword').value;
    const newPassword = document.getElementById('settingsNewPassword').value;
    
    if (!currentPassword) {
        settingsError.textContent = '请输入当前密码';
        settingsError.classList.remove('hidden');
        settingsSuccess.classList.add('hidden');
        return;
    }
    
    const updateData = {
        current_password: currentPassword
    };
    
    if (username) {
        updateData.username = username;
    }
    
    if (newPassword) {
        updateData.new_password = newPassword;
    }
    
    updateData.avatar = selectedAvatarColor;
    
    try {
        const response = await fetch('/api/user', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(updateData)
        });
        
        const data = await response.json();
        
        if (response.ok && data.success) {
            currentUser = data.user;
            updateUserUI();
            settingsSuccess.textContent = '保存成功！';
            settingsSuccess.classList.remove('hidden');
            settingsError.classList.add('hidden');
            
            document.getElementById('settingsCurrentPassword').value = '';
            document.getElementById('settingsNewPassword').value = '';
        } else {
            settingsError.textContent = data.error || '保存失败';
            settingsError.classList.remove('hidden');
            settingsSuccess.classList.add('hidden');
        }
    } catch (error) {
        settingsError.textContent = '网络错误，请重试';
        settingsError.classList.remove('hidden');
        settingsSuccess.classList.add('hidden');
        console.error('保存设置失败:', error);
    }
}

// 设置事件监听器
function setupEventListeners() {
    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        login(loginUsername.value, loginPassword.value);
    });
    
    backBtn.addEventListener('click', () => {
        if (currentPath) {
            const parent = currentPath.substring(0, currentPath.lastIndexOf('/'));
            loadFiles(parent);
        }
    });
    
    refreshBtn.addEventListener('click', () => {
        loadFiles(currentPath);
    });
    
    serverInfoBtn.addEventListener('click', showServerInfo);
    
    searchInput.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase();
        filterFiles(query);
    });
    
    document.addEventListener('click', (e) => {
        if (!contextMenu.contains(e.target)) {
            contextMenu.classList.add('hidden');
        }
        if (!userDropdown.contains(e.target) && !userAvatarBtn.contains(e.target)) {
            userDropdown.classList.add('hidden');
        }
    });
    
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeAllModals();
        }
    });
    
    userAvatarBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        userDropdown.classList.toggle('hidden');
    });
    
    settingsForm.addEventListener('submit', saveUserSettings);
    
    userSettingsModal.addEventListener('click', (e) => {
        if (e.target === userSettingsModal) {
            closeUserSettings();
        }
    });
}

async function loadFiles(path) {
    showLoading();
    
    try {
        const response = await fetch(`/api/files?path=${encodeURIComponent(path)}`);
        
        if (response.status === 401) {
            showLogin();
            return;
        }
        
        const data = await response.json();
        
        if (data.error) {
            showError(data.error);
            return;
        }
        
        currentPath = path;
        currentFiles = data.items;
        
        renderBreadcrumb(path);
        renderFileList(data.items);
        updateBackButton(data.parent);
        
        buildAudioPlaylist(data.items);
        
    } catch (error) {
        showError('加载文件失败: ' + error.message);
    } finally {
        hideLoading();
    }
}

function showLoading() {
    loadingState.classList.remove('hidden');
    emptyState.classList.add('hidden');
    fileList.innerHTML = '';
}

function hideLoading() {
    loadingState.classList.add('hidden');
}

function renderBreadcrumb(path) {
    breadcrumb.innerHTML = '';
    
    const rootItem = document.createElement('span');
    rootItem.className = 'breadcrumb-item';
    rootItem.innerHTML = '<i class="fas fa-home"></i> 根目录';
    rootItem.dataset.path = '';
    rootItem.addEventListener('click', () => loadFiles(''));
    breadcrumb.appendChild(rootItem);
    
    if (!path) return;
    
    const parts = path.split('/').filter(p => p);
    let currentBuildPath = '';
    
    parts.forEach((part, index) => {
        currentBuildPath += (currentBuildPath ? '/' : '') + part;
        const currentPath = currentBuildPath;
        
        const separator = document.createElement('span');
        separator.className = 'breadcrumb-separator';
        separator.innerHTML = '<i class="fas fa-chevron-right"></i>';
        breadcrumb.appendChild(separator);
        
        const item = document.createElement('span');
        item.className = 'breadcrumb-item';
        item.textContent = part;
        item.dataset.path = currentPath;
        item.addEventListener('click', () => loadFiles(currentPath));
        breadcrumb.appendChild(item);
    });
}

function renderFileList(files) {
    fileList.innerHTML = '';
    
    if (files.length === 0) {
        emptyState.classList.remove('hidden');
        return;
    }
    
    emptyState.classList.add('hidden');
    
    files.forEach((file, index) => {
        const fileItem = createFileElement(file, index);
        fileList.appendChild(fileItem);
    });
}

function createFileElement(file, index) {
    const div = document.createElement('div');
    div.className = 'file-item';
    div.dataset.index = index;
    div.dataset.path = file.relative_path;
    
    const iconClass = fileIcons[file.type] || fileIcons.other;
    const iconColorClass = file.type;
    
    div.innerHTML = `
        <div class="file-icon ${iconColorClass}">
            <i class="fas ${iconClass}"></i>
        </div>
        <div class="file-info">
            <div class="file-name" title="${file.name}">${file.name}</div>
            <div class="file-meta">
                ${file.is_dir ? '' : `<span>${file.size_formatted}</span>`}
                <span>${file.modified}</span>
            </div>
        </div>
        <div class="file-actions">
            ${getFileActions(file)}
        </div>
    `;
    
    div.addEventListener('click', (e) => {
        if (!e.target.closest('.file-actions')) {
            handleFileClick(file);
        }
    });
    
    div.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        showContextMenu(e, file);
    });
    
    return div;
}

function getFileActions(file) {
    let actions = '';
    
    if (file.is_dir) {
        actions += `<button class="btn-icon" onclick="event.stopPropagation(); loadFiles('${file.relative_path}')" title="打开">
            <i class="fas fa-folder-open"></i>
        </button>`;
    } else {
        actions += `<button class="btn-icon" onclick="event.stopPropagation(); downloadFile('${file.relative_path}')" title="下载">
            <i class="fas fa-download"></i>
        </button>`;
        
        if (['audio', 'video', 'image', 'document'].includes(file.type)) {
            actions += `<button class="btn-icon" onclick="event.stopPropagation(); previewFile('${file.relative_path}', '${file.type}')" title="预览">
                <i class="fas fa-eye"></i>
            </button>`;
        }
    }
    
    return actions;
}

function handleFileClick(file) {
    if (file.is_dir) {
        loadFiles(file.relative_path);
    } else {
        previewFile(file.relative_path, file.type);
    }
}

function showContextMenu(e, file) {
    contextMenu.style.left = e.pageX + 'px';
    contextMenu.style.top = e.pageY + 'px';
    contextMenu.classList.remove('hidden');
    
    const menuItems = contextMenu.querySelectorAll('li');
    menuItems.forEach(item => {
        item.onclick = () => {
            const action = item.dataset.action;
            handleContextAction(action, file);
            contextMenu.classList.add('hidden');
        };
    });
}

function handleContextAction(action, file) {
    switch (action) {
        case 'open':
            handleFileClick(file);
            break;
        case 'download':
            if (!file.is_dir) {
                downloadFile(file.relative_path);
            }
            break;
        case 'preview':
            if (!file.is_dir) {
                previewFile(file.relative_path, file.type);
            }
            break;
    }
}

function filterFiles(query) {
    if (!query) {
        renderFileList(currentFiles);
        return;
    }
    
    const filtered = currentFiles.filter(file => 
        file.name.toLowerCase().includes(query)
    );
    renderFileList(filtered);
}

function updateBackButton(parent) {
    backBtn.disabled = !parent && parent !== '';
    backBtn.style.opacity = (!parent && parent !== '') ? '0.5' : '1';
}

function downloadFile(path) {
    const link = document.createElement('a');
    link.href = `/api/download/${encodeURIComponent(path)}`;
    link.download = '';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

function previewFile(path, type) {
    switch (type) {
        case 'audio':
            playAudio(path);
            break;
        case 'video':
            playVideo(path);
            break;
        case 'image':
            showImage(path);
            break;
        case 'document':
            if (path.toLowerCase().endsWith('.pdf')) {
                showPdf(path);
            } else {
                showText(path);
            }
            break;
        case 'code':
        case 'other':
            showText(path);
            break;
    }
}

function setupAudioPlayer() {
    playerPlayPause.addEventListener('click', toggleAudio);
    playerPrev.addEventListener('click', playPrevAudio);
    playerNext.addEventListener('click', playNextAudio);
    playerClose.addEventListener('click', stopAudio);
    
    audioPlayer.addEventListener('ended', () => {
        playNextAudio();
    });
    
    audioPlayer.addEventListener('play', () => {
        isPlaying = true;
        updatePlayButton();
    });
    
    audioPlayer.addEventListener('pause', () => {
        isPlaying = false;
        updatePlayButton();
    });
}

function buildAudioPlaylist(files) {
    audioPlaylist = files.filter(f => f.type === 'audio');
}

function playAudio(path) {
    const index = audioPlaylist.findIndex(f => f.relative_path === path);
    if (index !== -1) {
        currentAudioIndex = index;
        loadAndPlayAudio(path);
    }
}

function loadAndPlayAudio(path) {
    const file = audioPlaylist.find(f => f.relative_path === path);
    if (!file) return;
    
    audioPlayer.src = `/api/stream/${encodeURIComponent(path)}`;
    audioPlayer.play();
    
    playerFileName.textContent = file.name;
    mediaPlayerBar.classList.remove('hidden');
}

function toggleAudio() {
    if (audioPlayer.paused) {
        audioPlayer.play();
    } else {
        audioPlayer.pause();
    }
}

function updatePlayButton() {
    const icon = playerPlayPause.querySelector('i');
    if (isPlaying) {
        icon.className = 'fas fa-pause';
    } else {
        icon.className = 'fas fa-play';
    }
}

function playPrevAudio() {
    if (audioPlaylist.length === 0) return;
    
    currentAudioIndex--;
    if (currentAudioIndex < 0) {
        currentAudioIndex = audioPlaylist.length - 1;
    }
    
    loadAndPlayAudio(audioPlaylist[currentAudioIndex].relative_path);
}

function playNextAudio() {
    if (audioPlaylist.length === 0) return;
    
    currentAudioIndex++;
    if (currentAudioIndex >= audioPlaylist.length) {
        currentAudioIndex = 0;
    }
    
    loadAndPlayAudio(audioPlaylist[currentAudioIndex].relative_path);
}

function stopAudio() {
    audioPlayer.pause();
    audioPlayer.src = '';
    mediaPlayerBar.classList.add('hidden');
    currentAudioIndex = -1;
    isPlaying = false;
}

function playVideo(path) {
    const filename = path.split('/').pop();
    videoTitle.textContent = filename;
    
    videoPlayer.src = `/api/stream/${encodeURIComponent(path)}`;
    videoModal.classList.remove('hidden');
    videoPlayer.play();
}

function closeVideoModal() {
    videoPlayer.pause();
    videoPlayer.src = '';
    videoModal.classList.add('hidden');
}

function setupPdfViewer() {
    if (typeof pdfjsLib !== 'undefined') {
        pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    }
    
    document.getElementById('pdfPrev').addEventListener('click', () => {
        if (pdfPageNum > 1) {
            pdfPageNum--;
            renderPdfPage(pdfPageNum);
        }
    });
    
    document.getElementById('pdfNext').addEventListener('click', () => {
        if (pdfDoc && pdfPageNum < pdfDoc.numPages) {
            pdfPageNum++;
            renderPdfPage(pdfPageNum);
        }
    });
    
    document.getElementById('pdfZoomIn').addEventListener('click', () => {
        pdfScale += 0.25;
        renderPdfPage(pdfPageNum);
    });
    
    document.getElementById('pdfZoomOut').addEventListener('click', () => {
        if (pdfScale > 0.25) {
            pdfScale -= 0.25;
            renderPdfPage(pdfPageNum);
        }
    });
}

async function showPdf(path) {
    const filename = path.split('/').pop();
    pdfTitle.textContent = filename;
    
    pdfModal.classList.remove('hidden');
    
    try {
        const url = `/api/stream/${encodeURIComponent(path)}`;
        pdfDoc = await pdfjsLib.getDocument(url).promise;
        pdfPageNum = 1;
        pdfScale = 1.0;
        
        updatePdfPageNum();
        renderPdfPage(pdfPageNum);
    } catch (error) {
        console.error('PDF加载失败:', error);
        alert('PDF文件加载失败');
    }
}

async function renderPdfPage(num) {
    if (!pdfDoc) return;
    
    const page = await pdfDoc.getPage(num);
    const canvas = pdfCanvas;
    const context = canvas.getContext('2d');
    
    const viewport = page.getViewport({ scale: pdfScale });
    canvas.height = viewport.height;
    canvas.width = viewport.width;
    
    const renderContext = {
        canvasContext: context,
        viewport: viewport
    };
    
    await page.render(renderContext).promise;
    updatePdfPageNum();
}

function updatePdfPageNum() {
    if (pdfDoc) {
        pdfPageNumEl.textContent = `${pdfPageNum} / ${pdfDoc.numPages}`;
    }
}

function closePdfModal() {
    pdfModal.classList.add('hidden');
    pdfDoc = null;
}

async function showText(path) {
    const filename = path.split('/').pop();
    textTitle.textContent = filename;
    
    try {
        const response = await fetch(`/api/preview/${encodeURIComponent(path)}`);
        const data = await response.json();
        
        if (data.error) {
            alert('无法预览此文件');
            return;
        }
        
        if (data.type === 'text') {
            textContent.textContent = data.content;
        } else {
            textContent.textContent = '[二进制文件，无法预览文本内容]';
        }
        
        textModal.classList.remove('hidden');
    } catch (error) {
        console.error('文本加载失败:', error);
        alert('文件加载失败');
    }
}

function closeTextModal() {
    textModal.classList.add('hidden');
}

function showImage(path) {
    imagePreview.src = `/api/stream/${encodeURIComponent(path)}`;
    imageModal.classList.remove('hidden');
}

function closeImageModal() {
    imageModal.classList.add('hidden');
    imagePreview.src = '';
}

async function showServerInfo() {
    try {
        const response = await fetch('/api/server-info');
        const data = await response.json();
        
        document.getElementById('serverIp').textContent = data.ip;
        document.getElementById('serverPort').textContent = data.port;
        
        const url = `http://${data.ip}:${data.port}`;
        document.getElementById('serverUrl').textContent = url;
        
        const qrContainer = document.getElementById('qrcode');
        qrContainer.innerHTML = '';
        new QRCode(qrContainer, {
            text: url,
            width: 200,
            height: 200,
            colorDark: '#000000',
            colorLight: '#ffffff',
            correctLevel: QRCode.CorrectLevel.M
        });
        
        serverInfoModal.classList.remove('hidden');
    } catch (error) {
        console.error('获取服务器信息失败:', error);
        alert('获取服务器信息失败');
    }
}

function closeServerInfoModal() {
    serverInfoModal.classList.add('hidden');
}

function closeAllModals() {
    closeVideoModal();
    closePdfModal();
    closeTextModal();
    closeImageModal();
    closeServerInfoModal();
    closeUserSettings();
}

function showError(message) {
    console.error(message);
    alert(message);
}

videoModal.addEventListener('click', (e) => {
    if (e.target === videoModal) {
        closeVideoModal();
    }
});

pdfModal.addEventListener('click', (e) => {
    if (e.target === pdfModal) {
        closePdfModal();
    }
});

textModal.addEventListener('click', (e) => {
    if (e.target === textModal) {
        closeTextModal();
    }
});

imageModal.addEventListener('click', (e) => {
    if (e.target === imageModal) {
        closeImageModal();
    }
});

serverInfoModal.addEventListener('click', (e) => {
    if (e.target === serverInfoModal) {
        closeServerInfoModal();
    }
});
