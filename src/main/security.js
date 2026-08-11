function createSecurityAdapter(safeStorage) {
  return {
    isAvailable() {
      return safeStorage.isEncryptionAvailable();
    },
    encrypt(value) {
      if (!safeStorage.isEncryptionAvailable()) throw new Error('System encryption is unavailable');
      return safeStorage.encryptString(value).toString('base64');
    },
    decrypt(value) {
      if (!safeStorage.isEncryptionAvailable()) throw new Error('System encryption is unavailable');
      return safeStorage.decryptString(Buffer.from(value, 'base64'));
    }
  };
}

module.exports = { createSecurityAdapter };
