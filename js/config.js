// 인터넷에서 할 때 쓰는 Firebase 웹 설정값 (인플루언쏴와 같은 프로젝트). 비밀번호가 아니라 공개 식별자라서 코드에 있어도 된다 (접근 제한은 firebase-rules.json)
export const FIREBASE = {
  "apiKey": "AIzaSyDaWuvq967n5sJQEO6EpG7lWRwjrqaUqqU",
  "authDomain": "pogyeok-gmae.firebaseapp.com",
  "databaseURL": "https://pogyeok-gmae-default-rtdb.asia-southeast1.firebasedatabase.app",
  "projectId": "pogyeok-gmae",
  "appId": "1:605010299171:web:8ca23decb8d14b571fa496"
};
// 인터넷 주소(https)로 열면 Firebase, 내 컴퓨터 서버(start.bat)로 열면 그 서버로 바로 연결
export const USE_FIREBASE = location.protocol === 'https:';
