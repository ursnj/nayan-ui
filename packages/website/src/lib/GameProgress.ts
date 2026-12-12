const DATABASE = "nayan-game-progress";
const STORE = "wins";

function openProgressDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function gameLevelTransaction(gameId: string, mode: "readonly" | "readwrite"): Promise<number> {
  const database = await openProgressDatabase();
  try {
    // Read and record the win in the same transaction so simultaneous wins in two tabs both count.
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(STORE, mode);
      const store = transaction.objectStore(STORE);
      const request = store.get(gameId);
      let level = 1;
      request.onsuccess = () => {
        const storedWins: unknown = request.result;
        const wins = typeof storedWins === "number" && Number.isSafeInteger(storedWins) && storedWins >= 0
          ? storedWins
          : 0;
        const updatedWins = wins + (mode === "readwrite" ? 1 : 0);
        if (mode === "readwrite") store.put(updatedWins, gameId);
        level = updatedWins + 1;
      };
      transaction.oncomplete = () => resolve(level);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}

export function getGameLevel(gameId: string): Promise<number> {
  return gameLevelTransaction(gameId, "readonly");
}

export function recordGameWin(gameId: string): Promise<number> {
  return gameLevelTransaction(gameId, "readwrite");
}
