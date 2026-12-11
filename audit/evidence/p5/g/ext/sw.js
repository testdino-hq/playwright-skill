self.addBadgeCount = async (n) => { await chrome.storage.local.set({ count: n }); return n * 2; };
