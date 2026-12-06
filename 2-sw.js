/* لا يوجد أي تخزين: كل طلب يمر إلى الشبكة كما هو، فلا يمكن أن تظهر نسخة قديمة */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function () { /* pass through to network */ });
