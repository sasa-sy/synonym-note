import { useAuth } from './authContext'
import { useDocument } from './hooks'
import { paths } from './paths'
import type { SyncSettings } from './types'

export function useSyncSettings(): SyncSettings | null {
  const auth = useAuth()
  const { data } = useDocument<SyncSettings>(auth.status === 'signedIn' ? paths.syncSettings(auth.uid) : null)
  return data
}
