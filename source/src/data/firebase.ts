import { initializeApp, type FirebaseApp } from 'firebase/app'
import { browserLocalPersistence, browserPopupRedirectResolver, indexedDBLocalPersistence, initializeAuth, type Auth } from 'firebase/auth'
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, type Firestore } from 'firebase/firestore'

/**
 * Firebase 초기화. 설정값은 .env(VITE_FIREBASE_*)에서 읽는다.
 * 화면 코드는 이 파일을 직접 쓰지 않고 src/data의 다른 함수를 거친다.
 */
const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

/** .env에 설정값이 모두 들어 있는지 */
export const isFirebaseConfigured = Object.values(config).every((v) => typeof v === 'string' && v.length > 0)

let app: FirebaseApp | undefined
let auth: Auth | undefined
let db: Firestore | undefined

function getApp(): FirebaseApp {
  if (!isFirebaseConfigured) throw new Error('Firebase 설정값이 없습니다. .env 파일을 확인해 주세요.')
  app ??= initializeApp(config)
  return app
}

/** 로그인 상태는 기기에 유지한다 (IndexedDB, 안 되면 localStorage). */
export function getFirebaseAuth(): Auth {
  // popupRedirectResolver가 없으면 Google 팝업이 auth/argument-error로 실패한다.
  auth ??= initializeAuth(getApp(), {
    persistence: [indexedDBLocalPersistence, browserLocalPersistence],
    popupRedirectResolver: browserPopupRedirectResolver,
  })
  preloadGoogleHelper(auth)
  return auth
}

let preloaded = false
/**
 * Google 로그인 도우미(숨은 창)를 미리 불러 둔다.
 * Firebase는 휴대폰·Safari에서만 미리 부르고 PC에서는 버튼을 누른 뒤에 부르는데,
 * 그 사이 시간이 지나면 Chrome이 로그인 창을 팝업으로 보고 막는다.
 * 공개 함수가 없어 Firebase 내부의 준비 함수(_initialize)를 부른다. 없거나 실패해도 버튼을 누르면 다시 시도한다.
 */
function preloadGoogleHelper(a: Auth) {
  // 데스크톱 앱(Tauri)에서는 Google 로그인을 쓰지 않으므로 부르지 않는다.
  if (preloaded || typeof window === 'undefined' || '__TAURI_INTERNALS__' in window) return
  preloaded = true
  const resolver = (a as unknown as { _popupRedirectResolver?: { _initialize?: (auth: Auth) => Promise<unknown> } })._popupRedirectResolver
  void a
    .authStateReady()
    .then(() => resolver?._initialize?.(a))
    .catch(() => {})
}

/** 오프라인 캐시를 켠 Firestore. 여러 탭에서 같은 캐시를 함께 쓴다. */
export function getDb(): Firestore {
  db ??= initializeFirestore(getApp(), {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  })
  return db
}
