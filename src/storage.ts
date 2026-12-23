export type Garment = {
  id: string
  photo: Blob
  cutout?: Blob
  lighting?: import('./lighting').Preset|'Off'
  original?: boolean
  turns?: number
  suggestion?: string
  needsReview?: boolean
  name: string
  category: string
  fit?: string
  warmth?: string
  color: string
  created: number
}

const storeName = 'garments'

function transact<T>(
  mode: 'readonly' | 'readwrite',
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('command-my-wear', 1)
    let blocked = false
    open.onblocked = () => {
      blocked = true
      reject(new Error('Close other wardrobe tabs and try again.'))
    }
    open.onerror = () => reject(open.error)
    open.onupgradeneeded = () => {
      open.result.createObjectStore(storeName, { keyPath: 'id' })
    }
    open.onsuccess = () => {
      const db = open.result
      try {
        if (blocked) return
        const tx = db.transaction(storeName, mode)
        tx.onabort = () => reject(tx.error ?? new Error('Wardrobe storage interrupted.'))
        const request = run(tx.objectStore(storeName))
        // A successful request can still be rolled back before commit.
        tx.oncomplete = () => resolve(request.result)
      } catch (error) {
        reject(error)
      } finally {
        // close() waits for pending transactions.
        db.close()
      }
    }
  })
}

export async function listGarments(): Promise<Garment[]> {
  const rows = await transact<Garment[]>('readonly', store => store.getAll())
  return rows.sort((a, b) => b.created - a.created)
}

export async function saveGarment(item: Garment): Promise<void> {
  await transact('readwrite', store => store.put(item))
}

export async function deleteGarment(id: string): Promise<void> {
  await transact('readwrite', store => store.delete(id))
}

// All downloaded files must be ready before starting the single write transaction.
export function replaceGarments(items:Garment[]){
  return transact('readwrite',store=>{
    const clear=store.clear()
    for(const item of items)store.put(item)
    return clear
  })
}
