if ('serviceWorker' in navigator && window.isSecureContext) {
    navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch(() => {
        console.warn('Offline game unavailable. Online play still works.');
    });
}
